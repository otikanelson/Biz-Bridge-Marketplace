// Turns marketplace events into an in-app notification plus a push message.
// Call these after the change is saved and before responding: on Vercel, work left running
// after the response may be frozen. They never throw.
import Notification from '../models/notification.js';
import { sendPush } from './push.js';

const artisanName = (u) => u?.businessName || u?.contactName || u?.username || 'The artisan';
const customerName = (u) => u?.fullName || u?.username || 'A customer';
const idOf = (v) => v?._id || v;

export async function notify(userId, { type, title, body, data = {} }) {
  try {
    await Notification.create({ user: userId, type, title, body, data });
    await sendPush(userId, { title, body, data: { type, ...data } });
  } catch (err) {
    console.error('[NOTIFY]', type, err.message);
  }
}

// `request` and `booking` must have customer, artisan and service populated.
export const requestCreated = (r) =>
  notify(idOf(r.artisan), {
    type: 'request_new',
    title: 'New request',
    body: `${customerName(r.customer)} asked for ${r.service?.title}. You have 7 days to reply.`,
    data: { requestId: r._id },
  });

export const requestAccepted = (r, booking) =>
  notify(idOf(r.customer), {
    type: 'booking_accepted',
    title: 'Request accepted',
    body: `${artisanName(r.artisan)} accepted. Confirm the agreement to go ahead.`,
    data: { requestId: r._id, bookingId: booking._id },
  });

export const requestDeclined = (r) =>
  notify(idOf(r.customer), {
    type: 'request_declined',
    title: 'Request declined',
    body: `${artisanName(r.artisan)} can't take on ${r.service?.title}.`,
    data: { requestId: r._id },
  });

export const requestCancelled = (r) =>
  notify(idOf(r.artisan), {
    type: 'request_cancelled',
    title: 'Request cancelled',
    body: `${customerName(r.customer)} cancelled their request for ${r.service?.title}.`,
    data: { requestId: r._id },
  });

const bookingData = (b) => ({ bookingId: b._id, requestId: idOf(b.serviceRequest) });

export const bookingConfirmed = (b) =>
  notify(idOf(b.artisan), {
    type: 'booking_confirmed',
    title: 'Agreement confirmed',
    body: `${customerName(b.customer)} confirmed. ${b.title} is now in progress.`,
    data: bookingData(b),
  });

export const bookingCompleted = (b) =>
  notify(idOf(b.artisan), {
    type: 'booking_completed',
    title: 'Job completed',
    body: `${customerName(b.customer)} marked ${b.title} as complete.`,
    data: bookingData(b),
  });

export const bookingCancelled = (b, byUserId) => {
  const byCustomer = idOf(b.customer).toString() === byUserId.toString();
  return notify(byCustomer ? idOf(b.artisan) : idOf(b.customer), {
    type: 'booking_cancelled',
    title: 'Booking cancelled',
    body: `${byCustomer ? customerName(b.customer) : artisanName(b.artisan)} cancelled ${b.title}.`,
    data: bookingData(b),
  });
};

export const bookingReviewed = (b, byUserId, rating) => {
  const byCustomer = idOf(b.customer).toString() === byUserId.toString();
  return notify(byCustomer ? idOf(b.artisan) : idOf(b.customer), {
    type: 'review_new',
    title: 'New review',
    body: `${byCustomer ? customerName(b.customer) : artisanName(b.artisan)} gave you ${rating}/5 for ${b.title}.`,
    data: bookingData(b),
  });
};
