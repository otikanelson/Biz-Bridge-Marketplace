// Ratings and counters are always recomputed from bookings, never incremented by hand,
// so they can't drift and the numbers shown on the site are traceable to real reviews.
import mongoose from 'mongoose';
import Booking from '../models/booking.js';
import Service from '../models/service.js';
import User from '../models/user.js';

const oid = (id) => new mongoose.Types.ObjectId(id.toString());
const round1 = (n) => Math.round(n * 10) / 10;

export async function recomputeServiceStats(serviceId) {
  const [stats] = await Booking.aggregate([
    { $match: { service: oid(serviceId) } },
    {
      $group: {
        _id: null,
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        reviewCount: { $sum: { $cond: [{ $gt: ['$reviews.byCustomer.rating', 0] }, 1, 0] } },
        ratingSum: { $sum: { $ifNull: ['$reviews.byCustomer.rating', 0] } },
      },
    },
  ]);
  const count = stats?.reviewCount || 0;
  await Service.updateOne(
    { _id: serviceId },
    {
      $set: {
        'ratings.average': count ? round1(stats.ratingSum / count) : 0,
        'ratings.count': count,
        'popular.bookingCount': stats?.completed || 0,
      },
    }
  );
}

export async function recomputeArtisanStats(artisanId) {
  const [stats] = await Booking.aggregate([
    { $match: { artisan: oid(artisanId) } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        reviewCount: { $sum: { $cond: [{ $gt: ['$reviews.byCustomer.rating', 0] }, 1, 0] } },
        ratingSum: { $sum: { $ifNull: ['$reviews.byCustomer.rating', 0] } },
      },
    },
  ]);
  const count = stats?.reviewCount || 0;
  await User.updateOne(
    { _id: artisanId },
    {
      $set: {
        'analytics.totalBookings': stats?.total || 0,
        'analytics.completedBookings': stats?.completed || 0,
        'analytics.averageRating': count ? round1(stats.ratingSum / count) : 0,
        'analytics.totalReviews': count,
      },
    }
  );
}

export async function refreshStatsForBooking(booking) {
  await Promise.all([recomputeServiceStats(booking.service._id || booking.service), recomputeArtisanStats(booking.artisan._id || booking.artisan)]);
}
