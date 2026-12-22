// Builds realistic requests and bookings for sample data and for the demo customer.
// Everything goes through the same pricing and agreement code as the live flow, so seeded
// records look exactly like ones created through the UI.
import ServiceRequest from '../models/serviceRequest.js';
import Booking from '../models/booking.js';
import User from '../models/user.js';
import { resolvePrice } from '../utils/pricing.js';
import { buildAgreementText } from '../utils/contractGenerator.js';
import { recomputeArtisanStats, recomputeServiceStats } from './ratings.js';

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (n) => new Date(Date.now() + n * DAY);

const firstTier = (service) =>
  service.pricing?.type === 'categorized' ? service.pricing.categories?.[0]?.name || null : null;

const MESSAGES = {
  Woodworking: 'Looking for a piece for a small living room. Can you come and measure first?',
  'Furniture Restoration': 'Two dining chairs are loose and the table top has water marks.',
  'Pottery & Ceramics': 'A set for four people, in a dark blue or green glaze if possible.',
  'Adire Textile': 'Indigo fabric for a family event, about five yards.',
  'Textile Art': 'Matching outfits for a group of eight at a wedding in March.',
  'Tie & Dye': 'Three faded cotton shirts to refresh in indigo.',
  Metalwork: 'Need a sliding gate for a compound, roughly 4 metres wide.',
  Beadwork: 'Traditional wedding beads for the bride, red and gold.',
  'Jewelry Making': 'A gift set for my sister’s birthday.',
  Shoemaking: 'One pair of brown sandals with a back strap.',
  Leathercraft: 'Looking for a bag that fits a 14-inch laptop.',
  'Hair Braiding & Styling': 'Medium knotless braids on Saturday morning at home.',
  'Calabash Carving': 'A carved bowl as a housewarming gift.',
  Sculpture: 'A small bust from a family photo.',
};

/**
 * Creates one request (and, unless the request stays open/declined, its booking) in a given state.
 * state: 'pending' | 'declined' | 'awaiting_confirmation' | 'in_progress' | 'completed' | 'cancelled'
 */
export async function createSampleOrder({ customer, service, artisan, state, daysAgo = 3, review = null, quote = null }) {
  const createdAt = daysFromNow(-daysAgo);
  const scheduled = state === 'completed' || state === 'cancelled' ? daysFromNow(-Math.max(1, daysAgo - 2)) : daysFromNow(5);
  const tier = firstTier(service);
  const negotiable = service.pricing?.type === 'negotiate';
  const lga = customer.customerLocation?.lga || 'Ikeja';

  const request = new ServiceRequest({
    customer: customer._id,
    artisan: artisan._id,
    service: service._id,
    message: MESSAGES[service.category] || 'Could you help with this? Happy to share more details.',
    selectedCategory: tier,
    budget: negotiable ? 40000 : null,
    preferredDate: scheduled,
    location: { lga, address: `${lga}, Lagos` },
    listedPrice: resolvePrice(service, { selectedCategory: tier }).amount,
    status: 'pending',
    expiresAt: new Date(createdAt.getTime() + 7 * DAY),
  });

  if (state === 'pending') {
    request.expiresAt = daysFromNow(7 - Math.min(daysAgo, 6));
    await request.save();
    await ServiceRequest.collection.updateOne({ _id: request._id }, { $set: { createdAt, updatedAt: createdAt } });
    return { request };
  }

  if (state === 'declined') {
    request.status = 'declined';
    request.artisanResponse = { declineReason: 'Fully booked on that date, sorry.', respondedAt: daysFromNow(-daysAgo + 1) };
    await request.save();
    await ServiceRequest.collection.updateOne({ _id: request._id }, { $set: { createdAt, updatedAt: createdAt } });
    return { request };
  }

  const respondedAt = new Date(createdAt.getTime() + DAY / 2);
  const quotedPrice = negotiable ? quote ?? 45000 : null;
  const price = resolvePrice(service, { selectedCategory: tier, quotedPrice });
  request.status = 'booked';
  request.artisanResponse = {
    message: 'Thanks for the details. Happy to take this on.',
    quotedPrice,
    estimatedDuration: price.duration,
    respondedAt,
  };

  const booking = new Booking({
    customer: customer._id,
    artisan: artisan._id,
    service: service._id,
    serviceRequest: request._id,
    title: service.title,
    notes: request.message,
    scheduledDate: scheduled,
    location: request.location,
    price: { pricingType: price.pricingType, tier: price.tier, amount: price.amount },
    duration: price.duration,
    artisanMessage: request.artisanResponse.message,
    status: 'awaiting_confirmation',
    timeline: [{ status: 'awaiting_confirmation', by: artisan._id, at: respondedAt, note: 'Artisan accepted the request' }],
    agreement: { artisanAcceptedAt: respondedAt, generatedAt: respondedAt },
  });
  booking.agreement.text = buildAgreementText({ booking, service, customer, artisan });
  request.booking = booking._id;

  const step = (status, at, by, note) => booking.timeline.push({ status, at, by, note });
  const confirmedAt = new Date(respondedAt.getTime() + DAY / 2);

  if (['in_progress', 'completed', 'cancelled'].includes(state)) {
    booking.status = 'in_progress';
    booking.agreement.customerAcceptedAt = confirmedAt;
    step('in_progress', confirmedAt, customer._id, 'Customer confirmed the agreement');
  }
  if (state === 'completed') {
    const doneAt = daysFromNow(-1 * Math.max(0.5, daysAgo / 3));
    booking.status = 'completed';
    booking.completedAt = doneAt;
    step('completed', doneAt, customer._id, 'Customer marked the job as complete');
    if (review) booking.set('reviews.byCustomer', { ...review, createdAt: doneAt });
  }
  if (state === 'cancelled') {
    booking.status = 'cancelled';
    booking.cancellation = { by: customer._id, reason: 'schedule_conflict', note: 'Travelling that week', at: daysFromNow(-1) };
    step('cancelled', daysFromNow(-1), customer._id, 'Travelling that week');
  }

  await request.save();
  await booking.save();
  await ServiceRequest.collection.updateOne({ _id: request._id }, { $set: { createdAt, updatedAt: createdAt } });
  // createdAt is immutable in Mongoose, so back-date through the driver.
  const lastChange = booking.timeline[booking.timeline.length - 1]?.at || respondedAt;
  await Booking.collection.updateOne({ _id: booking._id }, { $set: { createdAt: respondedAt, updatedAt: lastChange } });
  return { request, booking };
}

/** Gives the shared demo customer one order in every state, so the dashboard shows the whole flow. */
export async function seedDemoActivity(demoUser, services) {
  const usable = services.filter((s) => s.isActive);
  if (usable.length < 6) return 0;
  const artisans = new Map((await User.find({ _id: { $in: usable.map((s) => s.artisan) } })).map((a) => [a._id.toString(), a]));
  const pick = (i) => usable[(i * 5) % usable.length];

  const plan = [
    { state: 'awaiting_confirmation', daysAgo: 1 },
    { state: 'pending', daysAgo: 1 },
    { state: 'in_progress', daysAgo: 4 },
    { state: 'completed', daysAgo: 12 }, // left unreviewed on purpose: the visitor can review it
    { state: 'completed', daysAgo: 25, review: { rating: 5, comment: 'Exactly what we agreed. Thank you!' } },
    { state: 'declined', daysAgo: 9 },
  ];

  for (const [i, entry] of plan.entries()) {
    const service = pick(i);
    await createSampleOrder({ customer: demoUser, service, artisan: artisans.get(service.artisan.toString()), ...entry });
  }
  await refreshStats(usable);
  return plan.length;
}

export async function refreshStats(services) {
  const artisanIds = new Set();
  for (const s of services) {
    await recomputeServiceStats(s._id);
    artisanIds.add(s.artisan.toString());
  }
  for (const id of artisanIds) await recomputeArtisanStats(id);
}
