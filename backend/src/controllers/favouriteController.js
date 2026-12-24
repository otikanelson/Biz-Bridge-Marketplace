// Saved services and artisans. (The website's api/favourites.js already calls POST /favourites/add.)
import User from '../models/user.js';
import Service from '../models/service.js';
import { HttpError } from '../utils/http.js';
import { displayPrice } from '../utils/pricing.js';

const MAX_SAVED = 200;

// GET /api/favourites
export async function listFavourites(req, res) {
  const user = await User.findById(req.user._id)
    .select('savedServices savedArtisans')
    .populate({
      path: 'savedServices',
      match: { isActive: true },
      select: '-richContent',
      populate: { path: 'artisan', select: 'businessName contactName profileImage location isSample' },
    })
    .populate({
      path: 'savedArtisans',
      match: { isActive: true },
      select: 'businessName contactName profileImage location professional.specialties analytics isSample',
    });
  const services = (user.savedServices || []).filter(Boolean).map((s) => ({ ...s.toObject(), displayPrice: displayPrice(s) }));
  res.json({ success: true, services: services.reverse(), artisans: (user.savedArtisans || []).filter(Boolean).reverse() });
}

async function target(body) {
  if (body.serviceId) {
    if (!(await Service.exists({ _id: body.serviceId }))) throw new HttpError(404, 'Service not found');
    return { savedServices: body.serviceId };
  }
  if (body.artisanId) {
    if (!(await User.exists({ _id: body.artisanId, role: 'artisan', isActive: true }))) throw new HttpError(404, 'Artisan not found');
    return { savedArtisans: body.artisanId };
  }
  throw new HttpError(400, 'serviceId or artisanId is required');
}

const ids = async (userId) => {
  const u = await User.findById(userId).select('savedServices savedArtisans');
  return { serviceIds: u.savedServices || [], artisanIds: u.savedArtisans || [] };
};

// GET /api/favourites/ids — lets lists show which hearts are filled without loading everything
export async function listFavouriteIds(req, res) {
  res.json({ success: true, ...(await ids(req.user._id)) });
}

// POST /api/favourites/add  { serviceId } or { artisanId }
export async function addFavourite(req, res) {
  const change = await target(req.body);
  const { serviceIds, artisanIds } = await ids(req.user._id);
  if (serviceIds.length + artisanIds.length >= MAX_SAVED) throw new HttpError(400, `You can save up to ${MAX_SAVED} items`);
  await User.updateOne({ _id: req.user._id }, { $addToSet: change });
  res.json({ success: true, message: 'Saved', ...(await ids(req.user._id)) });
}

// POST /api/favourites/remove  { serviceId } or { artisanId }
export async function removeFavourite(req, res) {
  const { serviceId, artisanId } = req.body;
  if (!serviceId && !artisanId) throw new HttpError(400, 'serviceId or artisanId is required');
  await User.updateOne({ _id: req.user._id }, { $pull: serviceId ? { savedServices: serviceId } : { savedArtisans: artisanId } });
  res.json({ success: true, message: 'Removed', ...(await ids(req.user._id)) });
}
