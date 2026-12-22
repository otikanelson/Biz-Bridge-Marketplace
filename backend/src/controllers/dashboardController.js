// One request that gives a dashboard everything it needs for its header:
// counts per status, the items that need the user's attention, and a few totals.
import mongoose from 'mongoose';
import ServiceRequest from '../models/serviceRequest.js';
import Booking from '../models/booking.js';
import Service from '../models/service.js';
import User from '../models/user.js';
import { REQUEST_POPULATE } from './requestController.js';
import { BOOKING_POPULATE } from './bookingController.js';

const countBy = async (Model, match) => {
  const rows = await Model.aggregate([{ $match: match }, { $group: { _id: '$status', n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
};

async function customerSummary(user) {
  const id = new mongoose.Types.ObjectId(user._id.toString());
  await ServiceRequest.expireStale({ customer: id });

  const [requests, bookings, toConfirm, toReview] = await Promise.all([
    countBy(ServiceRequest, { customer: id }),
    countBy(Booking, { customer: id }),
    Booking.find({ customer: id, status: 'awaiting_confirmation' }).select('-agreement.text').populate(BOOKING_POPULATE).sort({ updatedAt: -1 }).limit(5),
    Booking.find({ customer: id, status: 'completed', 'reviews.byCustomer.rating': { $exists: false } })
      .select('-agreement.text')
      .populate(BOOKING_POPULATE)
      .sort({ completedAt: -1 })
      .limit(5),
  ]);

  return {
    role: 'customer',
    counts: { requests, bookings },
    attention: { toConfirm, toReview },
  };
}

async function artisanSummary(user) {
  const id = new mongoose.Types.ObjectId(user._id.toString());
  await ServiceRequest.expireStale({ artisan: id });

  const [requests, bookings, newRequests, services, profile] = await Promise.all([
    countBy(ServiceRequest, { artisan: id }),
    countBy(Booking, { artisan: id }),
    ServiceRequest.find({ artisan: id, status: 'pending' }).populate(REQUEST_POPULATE).sort({ expiresAt: 1 }).limit(5),
    Service.aggregate([
      { $match: { artisan: id } },
      { $group: { _id: null, total: { $sum: 1 }, active: { $sum: { $cond: ['$isActive', 1, 0] } } } },
    ]),
    User.findById(id).select('analytics businessName'),
  ]);

  return {
    role: 'artisan',
    counts: { requests, bookings },
    attention: { newRequests },
    listings: { total: services[0]?.total || 0, active: services[0]?.active || 0 },
    rating: {
      average: profile?.analytics?.averageRating || 0,
      count: profile?.analytics?.totalReviews || 0,
    },
  };
}

// GET /api/dashboard/summary
export async function getSummary(req, res) {
  const summary = req.user.role === 'artisan' ? await artisanSummary(req.user) : await customerSummary(req.user);
  res.json({ success: true, ...summary });
}
