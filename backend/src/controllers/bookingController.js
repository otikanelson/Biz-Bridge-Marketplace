// Bookings: created when an artisan accepts a request. See models/booking.js for the lifecycle.
import Booking from '../models/booking.js';
import { HttpError, pagination } from '../utils/http.js';
import { refreshStatsForBooking } from '../services/ratings.js';
import { bookingCancelled, bookingCompleted, bookingConfirmed, bookingReviewed } from '../services/notifications.js';

export const BOOKING_POPULATE = [
  { path: 'customer', select: 'fullName username profileImage customerLocation isDemo' },
  { path: 'artisan', select: 'businessName contactName username profileImage location phoneNumber' },
  { path: 'service', select: 'title category images pricing isSample' },
];

async function listBookings(req, res, filter) {
  const { page, limit, skip } = pagination(req.query);
  const query = { ...filter };
  if (req.query.status && req.query.status !== 'all') query.status = req.query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(query).select('-agreement.text').populate(BOOKING_POPULATE).sort({ updatedAt: -1 }).skip(skip).limit(limit),
    Booking.countDocuments(query),
  ]);
  res.json({ success: true, bookings, total, page, pages: Math.ceil(total / limit) || 1 });
}

// GET /api/bookings/mine  (customer)
export const getMyBookings = (req, res) => listBookings(req, res, { customer: req.user._id });

// GET /api/bookings/work  (artisan)
export const getMyWork = (req, res) => listBookings(req, res, { artisan: req.user._id });

async function loadForParty(id, user) {
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (!booking.partyOf(user._id)) throw new HttpError(403, 'You can only view your own bookings');
  return booking;
}

// `tell` notifies the other party once names are loaded
const respond = async (res, booking, message, tell) => {
  await booking.populate(BOOKING_POPULATE);
  if (tell) await tell(booking);
  res.json({ success: true, message, booking });
};

// GET /api/bookings/:id  (includes the agreement text)
export async function getBooking(req, res) {
  const booking = await loadForParty(req.params.id, req.user);
  await respond(res, booking);
}

// POST /api/bookings/:id/confirm  (customer accepts the agreement)
export async function confirmBooking(req, res) {
  const booking = await loadForParty(req.params.id, req.user);
  booking.confirmAgreement(req.user._id);
  await booking.save();
  await respond(res, booking, 'Agreement confirmed. The job is now in progress.', bookingConfirmed);
}

// POST /api/bookings/:id/complete  (customer)
export async function completeBooking(req, res) {
  const booking = await loadForParty(req.params.id, req.user);
  booking.complete(req.user._id);
  await booking.save();
  await refreshStatsForBooking(booking);
  await respond(res, booking, 'Marked as complete. You can now leave a review.', bookingCompleted);
}

// POST /api/bookings/:id/cancel  { reason, note }
export async function cancelBooking(req, res) {
  const booking = await loadForParty(req.params.id, req.user);
  booking.cancel(req.user._id, req.body.reason, req.body.note);
  await booking.save();
  await refreshStatsForBooking(booking);
  await respond(res, booking, 'Booking cancelled', (b) => bookingCancelled(b, req.user._id));
}

// POST /api/bookings/:id/review  { rating, comment }
export async function reviewBooking(req, res) {
  const booking = await loadForParty(req.params.id, req.user);
  booking.addReview(req.user._id, req.body.rating, req.body.comment);
  await booking.save();
  await refreshStatsForBooking(booking);
  await respond(res, booking, 'Thanks for your review', (b) => bookingReviewed(b, req.user._id, Number(req.body.rating)));
}
