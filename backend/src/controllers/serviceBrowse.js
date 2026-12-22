// GET /api/services and GET /api/services/search — one implementation for browsing.
// Filtering, sorting (including by price across pricing models) and paging all run in MongoDB.
import mongoose from 'mongoose';
import Service from '../models/service.js';
import { displayPrice } from '../utils/pricing.js';
import { pagination } from '../utils/http.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_low: { hasPrice: -1, sortPrice: 1, createdAt: -1 },
  price_high: { hasPrice: -1, sortPrice: -1, createdAt: -1 },
  rating: { 'ratings.average': -1, 'ratings.count': -1, createdAt: -1 },
  popular: { 'popular.bookingCount': -1, createdAt: -1 },
};

export async function browseServices(req, res) {
  const { search, category, location, pricingType, minPrice, maxPrice, artisanId } = req.query;
  const sortKey = SORTS[req.query.sort] ? req.query.sort : 'newest';
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 12, maxLimit: 48 });

  const match = { isActive: true };
  if (category) match.category = category;
  if (pricingType) match['pricing.type'] = pricingType;
  if (location) match['locations.lga'] = location;
  if (artisanId && mongoose.isValidObjectId(artisanId)) match.artisan = new mongoose.Types.ObjectId(artisanId);
  if (search?.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    match.$or = [{ title: rx }, { description: rx }, { tags: rx }, { category: rx }];
  }

  const priceRange = {};
  if (minPrice) priceRange.$gte = Number(minPrice);
  if (maxPrice) priceRange.$lte = Number(maxPrice);

  const [result] = await Service.aggregate([
    { $match: match },
    {
      $addFields: {
        sortPrice: {
          $switch: {
            branches: [
              { case: { $eq: ['$pricing.type', 'fixed'] }, then: '$pricing.basePrice' },
              { case: { $eq: ['$pricing.type', 'categorized'] }, then: { $min: '$pricing.categories.price' } },
            ],
            default: null,
          },
        },
      },
    },
    { $addFields: { hasPrice: { $cond: [{ $gt: ['$sortPrice', null] }, 1, 0] } } },
    ...(Object.keys(priceRange).length ? [{ $match: { sortPrice: priceRange } }] : []),
    { $sort: SORTS[sortKey] },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'users',
              localField: 'artisan',
              foreignField: '_id',
              as: 'artisan',
              pipeline: [
                { $project: { businessName: 1, contactName: 1, profileImage: 1, location: 1, analytics: 1, isSample: 1 } },
              ],
            },
          },
          { $unwind: { path: '$artisan', preserveNullAndEmptyArrays: true } },
          { $project: { richContent: 0 } },
        ],
        total: [{ $count: 'n' }],
      },
    },
  ]);

  const total = result.total[0]?.n || 0;
  const services = result.items.map((s) => ({ ...s, displayPrice: displayPrice(s) }));
  const pages = Math.ceil(total / limit) || 1;
  res.json({ success: true, services, total, page, pages, currentPage: page, totalPages: pages });
}
