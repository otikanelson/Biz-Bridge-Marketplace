// Clears everything the shared demo customer has done, without touching anyone else.
// Ids are gathered first and deleted by explicit list (never "everything except").
import User from '../models/user.js';
import ServiceRequest from '../models/serviceRequest.js';
import Booking from '../models/booking.js';
import EmailMessage from '../models/emailMessage.js';
import Message from '../models/message.js';
import Notification from '../models/notification.js';
import { refreshStatsForBooking } from './ratings.js';

export async function planDemoReset(demoUserId) {
  const demoUser = await User.findById(demoUserId);
  if (!demoUser) throw new Error('Demo user not found');
  if (!demoUser.isDemo) throw new Error('Refusing to reset: this account is not marked as the demo account');

  const [requests, bookings, emails] = await Promise.all([
    ServiceRequest.find({ customer: demoUser._id }).select('_id'),
    Booking.find({ customer: demoUser._id }).select('_id service artisan'),
    EmailMessage.find({ user: demoUser._id }).select('_id'),
  ]);
  return { demoUser, requests, bookings, emails };
}

export async function resetDemoCustomer(demoUserId) {
  const { demoUser, requests, bookings, emails } = await planDemoReset(demoUserId);

  await Booking.deleteMany({ _id: { $in: bookings.map((b) => b._id) } });
  await ServiceRequest.deleteMany({ _id: { $in: requests.map((r) => r._id) } });
  await EmailMessage.deleteMany({ _id: { $in: emails.map((e) => e._id) } });
  await Message.deleteMany({ request: { $in: requests.map((r) => r._id) } });
  await Notification.deleteMany({ user: demoUser._id });

  // Reviews the demo customer left are gone now; recompute the affected ratings.
  const seen = new Set();
  for (const b of bookings) {
    const key = `${b.service}-${b.artisan}`;
    if (!seen.has(key)) {
      seen.add(key);
      await refreshStatsForBooking(b);
    }
  }

  await User.updateOne(
    { _id: demoUser._id },
    {
      $set: {
        fullName: 'Demo Customer',
        profileImage: null,
        savedAddresses: [],
        savedArtisans: [],
        savedServices: [],
        bookingHistory: [],
        'preferences.favoriteCategories': [],
      },
    }
  );
  // Extend here if the demo account gains more server-side state (e.g. a saved booking list).

  return { requestsDeleted: requests.length, bookingsDeleted: bookings.length, emailsDeleted: emails.length };
}
