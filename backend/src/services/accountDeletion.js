// Permanently closes an account. Required by Google Play and the App Store.
//
// Deleted:    listings, favourites, saved addresses, chat messages they sent, notifications,
//             push tokens, demo emails, and every personal field on the account.
// Kept:       requests and bookings, because the other person has a record of the job too.
//             The deleted user's name, street address and landmark are removed from them.
// Open work:  pending requests and active bookings are cancelled and the other side is told.
import crypto from 'crypto';
import User from '../models/user.js';
import Service from '../models/service.js';
import ServiceRequest from '../models/serviceRequest.js';
import Booking from '../models/booking.js';
import EmailMessage from '../models/emailMessage.js';
import Notification from '../models/notification.js';
import Message from '../models/message.js';
import { BOOKING_POPULATE } from '../controllers/bookingController.js';
import { REQUEST_POPULATE } from '../controllers/requestController.js';
import { bookingCancelled, requestCancelled, requestDeclined } from './notifications.js';

const GONE = 'Deleted user';

function redactAgreement(text, role, lga) {
  if (!text) return text;
  if (role === 'artisan') return text.replace(/^Artisan: .*$/m, `Artisan: ${GONE}`);
  return text
    .replace(/^Customer: .*$/m, `Customer: ${GONE}`)
    .replace(/^Location: .*$/m, `Location: ${[lga, 'Lagos'].filter(Boolean).join(', ')}`);
}

export async function deleteAccount(user) {
  const id = user._id;
  const mine = { [user.role]: id }; // { customer: id } or { artisan: id }

  // 1. Close open work and tell the other side (while the name is still there to show).
  const openRequests = await ServiceRequest.find({ ...mine, status: 'pending' }).populate(REQUEST_POPULATE);
  for (const r of openRequests) {
    if (user.role === 'customer') r.status = 'cancelled';
    else {
      r.status = 'declined';
      r.set('artisanResponse.declineReason', 'This artisan closed their account.');
      r.set('artisanResponse.respondedAt', new Date());
    }
    await r.save();
    await (user.role === 'customer' ? requestCancelled(r) : requestDeclined(r));
  }
  const openBookings = await Booking.find({ ...mine, status: { $in: ['awaiting_confirmation', 'in_progress'] } });
  for (const b of openBookings) {
    b.cancel(id, 'other', 'This account was closed.');
    await b.save();
    await b.populate(BOOKING_POPULATE);
    await bookingCancelled(b, id);
  }

  // 2. Remove personal details from the shared records that stay.
  for (const b of await Booking.find(mine)) {
    b.agreement.text = redactAgreement(b.agreement?.text, user.role, b.location?.lga);
    if (user.role === 'customer') {
      b.set('location.address', undefined);
      b.set('location.landmark', undefined);
    }
    await b.save();
  }
  if (user.role === 'customer') {
    await ServiceRequest.updateMany(mine, { $unset: { 'location.address': '', 'location.landmark': '' } });
  }

  // 3. Delete what belongs only to them.
  const services = await Service.find({ artisan: id }).select('_id');
  await Promise.all([
    Service.deleteMany({ artisan: id }),
    Message.deleteMany({ sender: id }),
    Notification.deleteMany({ user: id }),
    EmailMessage.deleteMany({ user: id }),
    User.updateMany({ savedArtisans: id }, { $pull: { savedArtisans: id } }),
    User.updateMany(
      { savedServices: { $in: services.map((s) => s._id) } },
      { $pull: { savedServices: { $in: services.map((s) => s._id) } } }
    ),
  ]);

  // 4. Replace the account with an empty shell, so old bookings still have something to point at.
  const shell = {
    email: `deleted-${id}@deleted.invalid`,
    username: `del_${id}`,
    password: crypto.randomBytes(32).toString('hex'), // not a valid hash, so nothing can match it
    role: user.role,
    isActive: false,
    createdAt: user.createdAt,
    updatedAt: new Date(),
  };
  if (user.role === 'customer') shell.fullName = GONE;
  else {
    Object.assign(shell, {
      contactName: GONE,
      businessName: GONE,
      phoneNumber: '0000000000',
      location: { city: 'Lagos', state: 'Lagos', lga: user.location?.lga || 'Lagos' },
    });
  }
  // Through the driver: replaces the whole document, so fields added later are wiped too.
  await User.collection.replaceOne({ _id: id }, shell);
}
