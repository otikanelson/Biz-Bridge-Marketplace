// Public reviews. They live on bookings (see models/booking.js); this only reads them.
import mongoose from 'mongoose';
import Booking from '../models/booking.js';
import { HttpError, pagination } from '../utils/http.js';

// "Ada Obi" → "Ada O." so full customer names aren't public
const publicName = (user) => {
  if (!user || user.isActive === false) return 'Deleted user';
  const [first, ...rest] = (user.fullName || user.username || 'Customer').trim().split(/\s+/);
  return rest.length ? `${first} ${rest.at(-1)[0].toUpperCase()}.` : first;
};

async function listReviews(req, res, field, id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Not found');
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 10 });
  const filter = { [field]: new mongoose.Types.ObjectId(id), 'reviews.byCustomer.rating': { $gte: 1 } };

  const [bookings, rows] = await Promise.all([
    Booking.find(filter)
      .select('reviews.byCustomer customer service title')
      .populate('customer', 'fullName username profileImage isActive isSample isDemo')
      .sort({ 'reviews.byCustomer.createdAt': -1 })
      .skip(skip)
      .limit(limit),
    Booking.aggregate([{ $match: filter }, { $group: { _id: '$reviews.byCustomer.rating', n: { $sum: 1 } } }]),
  ]);
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  rows.forEach((r) => { breakdown[r._id] = r.n; });
  const total = rows.reduce((sum, r) => sum + r.n, 0);
  const average = total ? Math.round((rows.reduce((sum, r) => sum + r._id * r.n, 0) / total) * 10) / 10 : 0;

  res.json({
    success: true,
    reviews: bookings.map((b) => ({
      _id: b._id,
      rating: b.reviews.byCustomer.rating,
      comment: b.reviews.byCustomer.comment || '',
      createdAt: b.reviews.byCustomer.createdAt,
      serviceTitle: b.title,
      author: {
        name: publicName(b.customer),
        profileImage: b.customer?.isActive === false ? null : b.customer?.profileImage || null,
        isSample: !!b.customer?.isSample || !!b.customer?.isDemo,
      },
    })),
    average,
    breakdown,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
}

// GET /api/services/:serviceId/reviews
export const getServiceReviews = (req, res) => listReviews(req, res, 'service', req.params.serviceId);
// GET /api/users/:userId/reviews
export const getArtisanReviews = (req, res) => listReviews(req, res, 'artisan', req.params.userId);
