// Service requests: a customer asks for a service, the artisan accepts (creating a booking)
// or declines. See models/serviceRequest.js for the full lifecycle.
import ServiceRequest from '../models/serviceRequest.js';
import Booking from '../models/booking.js';
import Service from '../models/service.js';
import User from '../models/user.js';
import { resolvePrice } from '../utils/pricing.js';
import { buildAgreementText } from '../utils/contractGenerator.js';
import { HttpError, pagination } from '../utils/http.js';
import { recomputeArtisanStats } from '../services/ratings.js';
import { requestAccepted, requestCancelled, requestCreated, requestDeclined } from '../services/notifications.js';
import { isBlockedBetween } from '../utils/blocks.js';

export const REQUEST_POPULATE = [
  { path: 'customer', select: 'fullName username profileImage customerLocation isDemo' },
  { path: 'artisan', select: 'businessName contactName username profileImage location' },
  { path: 'service', select: 'title category images pricing isActive isSample' },
  { path: 'booking', select: 'status scheduledDate price' },
];

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// POST /api/service-requests  (customer, verified email)
export async function createRequest(req, res) {
  const { serviceId, message, selectedCategory, budget, preferredDate, location = {} } = req.body;

  if (!serviceId) throw new HttpError(400, 'serviceId is required');
  const service = await Service.findById(serviceId);
  if (!service || !service.isActive) throw new HttpError(404, 'This service is not available');
  if (service.artisan.toString() === req.user._id.toString()) {
    throw new HttpError(400, "You can't request your own service");
  }

  if (await isBlockedBetween(service.artisan, req.user._id)) {
    throw new HttpError(403, "You can't send requests to this artisan");
  }

  if (service.pricing?.type === 'categorized') {
    const tiers = (service.pricing.categories || []).map((c) => c.name);
    if (!selectedCategory || !tiers.includes(selectedCategory)) {
      throw new HttpError(400, 'Choose one of the options listed for this service');
    }
  }

  const date = preferredDate ? new Date(preferredDate) : null;
  if (!date || Number.isNaN(date.getTime())) throw new HttpError(400, 'Pick a preferred start date');
  if (date < startOfToday()) throw new HttpError(400, 'The preferred date cannot be in the past');

  const alreadyOpen = await ServiceRequest.exists({
    customer: req.user._id,
    service: service._id,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  });
  if (alreadyOpen) throw new HttpError(409, 'You already have an open request for this service');

  const { amount } = resolvePrice(service, { selectedCategory });
  const request = await ServiceRequest.create({
    customer: req.user._id,
    artisan: service.artisan,
    service: service._id,
    message,
    selectedCategory: service.pricing?.type === 'categorized' ? selectedCategory : null,
    budget: budget ? Number(budget) : null,
    preferredDate: date,
    location: { lga: location.lga, address: location.address, landmark: location.landmark },
    listedPrice: amount,
  });

  await request.populate(REQUEST_POPULATE);
  await requestCreated(request);
  res.status(201).json({ success: true, message: 'Request sent to the artisan', request });
}

async function listRequests(req, res, filter) {
  const { page, limit, skip } = pagination(req.query);
  await ServiceRequest.expireStale(filter);

  const query = { ...filter };
  if (req.query.status && req.query.status !== 'all') query.status = req.query.status;

  const [requests, total] = await Promise.all([
    ServiceRequest.find(query).populate(REQUEST_POPULATE).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ServiceRequest.countDocuments(query),
  ]);
  res.json({ success: true, requests, total, page, pages: Math.ceil(total / limit) || 1 });
}

// GET /api/service-requests/mine  (customer)
export const getMyRequests = (req, res) => listRequests(req, res, { customer: req.user._id });

// GET /api/service-requests/inbox  (artisan)
export const getInbox = (req, res) => listRequests(req, res, { artisan: req.user._id });

async function loadForParty(id, user) {
  const request = await ServiceRequest.findById(id);
  if (!request) throw new HttpError(404, 'Request not found');
  const uid = user._id.toString();
  if (request.customer.toString() !== uid && request.artisan.toString() !== uid) {
    throw new HttpError(403, 'You can only view your own requests');
  }
  return request;
}

// GET /api/service-requests/:id
export async function getRequest(req, res) {
  await ServiceRequest.expireStale({ _id: req.params.id });
  const request = await loadForParty(req.params.id, req.user);
  await request.populate(REQUEST_POPULATE);
  res.json({ success: true, request });
}

// POST /api/service-requests/:id/accept  (artisan)
// Accepting creates the booking. The request is claimed atomically first, so two
// clicks (or two tabs) can't create two bookings.
export async function acceptRequest(req, res) {
  const { message, quotedPrice, estimatedDuration } = req.body;
  const existing = await loadForParty(req.params.id, req.user);
  if (existing.artisan.toString() !== req.user._id.toString()) {
    throw new HttpError(403, 'Only the artisan can accept this request');
  }

  const quote = quotedPrice === undefined || quotedPrice === '' || quotedPrice === null ? null : Number(quotedPrice);
  if (quote !== null && (Number.isNaN(quote) || quote < 0)) throw new HttpError(400, 'Quoted price must be a positive number');

  const claimed = await ServiceRequest.findOneAndUpdate(
    { _id: existing._id, status: 'pending', expiresAt: { $gt: new Date() } },
    {
      $set: {
        status: 'booked',
        'artisanResponse.message': message || '',
        'artisanResponse.quotedPrice': quote,
        'artisanResponse.estimatedDuration': estimatedDuration || '',
        'artisanResponse.respondedAt': new Date(),
      },
    },
    { new: true }
  );
  if (!claimed) throw new HttpError(409, `This request is already ${existing.status === 'pending' ? 'expired' : existing.status}`);

  try {
    const [service, customer, artisan] = await Promise.all([
      Service.findById(claimed.service),
      User.findById(claimed.customer),
      User.findById(claimed.artisan),
    ]);
    // Artisans can only set their own price on negotiable services; listed prices are honoured otherwise.
    const negotiable = (service?.pricing?.type || 'negotiate') === 'negotiate';
    const price = resolvePrice(service, {
      selectedCategory: claimed.selectedCategory,
      quotedPrice: negotiable ? quote : null,
      estimatedDuration,
    });

    const booking = new Booking({
      customer: claimed.customer,
      artisan: claimed.artisan,
      service: claimed.service,
      serviceRequest: claimed._id,
      title: service?.title || 'Service booking',
      notes: claimed.message,
      scheduledDate: claimed.preferredDate,
      location: claimed.location,
      price: { pricingType: price.pricingType, tier: price.tier, amount: price.amount },
      duration: price.duration,
      artisanMessage: message || '',
      status: 'awaiting_confirmation',
      timeline: [{ status: 'awaiting_confirmation', by: req.user._id, note: 'Artisan accepted the request' }],
      agreement: { artisanAcceptedAt: new Date(), generatedAt: new Date() },
    });
    booking.agreement.text = buildAgreementText({ booking, service, customer, artisan });
    await booking.save();

    claimed.booking = booking._id;
    await claimed.save();
    await recomputeArtisanStats(claimed.artisan);

    await claimed.populate(REQUEST_POPULATE);
    await requestAccepted(claimed, booking);
    res.json({ success: true, message: 'Request accepted. The customer will be asked to confirm.', request: claimed, booking });
  } catch (err) {
    // Roll the request back so the artisan can try again.
    await ServiceRequest.updateOne({ _id: claimed._id }, { $set: { status: 'pending', booking: null } });
    throw err;
  }
}

// POST /api/service-requests/:id/decline  (artisan)
export async function declineRequest(req, res) {
  const request = await loadForParty(req.params.id, req.user);
  request.decline(req.user._id, req.body.reason);
  await request.save();
  await request.populate(REQUEST_POPULATE);
  await requestDeclined(request);
  res.json({ success: true, message: 'Request declined', request });
}

// POST /api/service-requests/:id/cancel  (customer)
export async function cancelRequest(req, res) {
  const request = await loadForParty(req.params.id, req.user);
  request.cancel(req.user._id);
  await request.save();
  await request.populate(REQUEST_POPULATE);
  await requestCancelled(request);
  res.json({ success: true, message: 'Request cancelled', request });
}
