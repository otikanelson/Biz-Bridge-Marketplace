// Turns service requests and bookings into one "order" shape, so both dashboards can show
// them in a single list (the way an online store shows orders) with consistent status text.
import { artisanName, customerName, dayMonth, naira, shortDate, timeLeft } from '../../utils/format';

export const STAGES = ['Requested', 'Accepted', 'Confirmed', 'Completed'];

export function fromRequest(r) {
  return {
    key: `r-${r._id}`,
    kind: 'request',
    id: r._id,
    status: r.status, // pending | declined | cancelled | expired
    stage: 0,
    ended: r.status !== 'pending',
    placedAt: r.createdAt,
    updatedAt: r.updatedAt,
    service: r.service,
    artisan: r.artisan,
    customer: r.customer,
    amount: r.listedPrice,
    pricingType: r.service?.pricing?.type,
    tier: r.selectedCategory,
    budget: r.budget,
    scheduledDate: r.preferredDate,
    location: r.location,
    message: r.message,
    expiresAt: r.expiresAt,
    declineReason: r.artisanResponse?.declineReason,
  };
}

export function fromBooking(b) {
  const stage =
    { awaiting_confirmation: 1, in_progress: 2, completed: 3 }[b.status] ?? (b.agreement?.customerAcceptedAt ? 2 : 1);
  return {
    key: `b-${b._id}`,
    kind: 'booking',
    id: b._id,
    status: b.status, // awaiting_confirmation | in_progress | completed | cancelled
    stage,
    ended: b.status === 'cancelled',
    placedAt: b.createdAt,
    updatedAt: b.updatedAt,
    service: b.service,
    artisan: b.artisan,
    customer: b.customer,
    amount: b.price?.amount,
    pricingType: b.price?.pricingType,
    tier: b.price?.tier,
    scheduledDate: b.scheduledDate,
    completedAt: b.completedAt,
    duration: b.duration,
    location: b.location,
    message: b.notes,
    artisanMessage: b.artisanMessage,
    reviewByCustomer: b.reviews?.byCustomer,
    reviewByArtisan: b.reviews?.byArtisan,
    cancellation: b.cancellation,
  };
}

/** Merge requests and bookings; a booked request is represented by its booking. */
export function mergeOrders(requests = [], bookings = []) {
  return [...requests.filter((r) => r.status !== 'booked').map(fromRequest), ...bookings.map(fromBooking)].sort(
    (a, b) => new Date(b.updatedAt || b.placedAt) - new Date(a.updatedAt || a.placedAt)
  );
}

export function priceLabel(order) {
  if (order.amount !== null && order.amount !== undefined) return naira(order.amount);
  return order.kind === 'request' ? 'Quote on request' : 'To agree in person';
}

// tone → tailwind classes for the headline
export const TONES = {
  amber: 'text-amber-700',
  sky: 'text-sky-700',
  green: 'text-emerald-700',
  red: 'text-red-700',
  gray: 'text-gray-600',
};

/** Headline + tone + filter bucket for an order, from the viewer's side. */
export function describe(order, viewer) {
  const other = viewer === 'customer' ? artisanName(order.artisan) : customerName(order.customer);
  const byMe = order.cancellation?.by && order.cancellation.by === (viewer === 'customer' ? order.customer?._id : order.artisan?._id);

  switch (order.status) {
    case 'pending':
      return viewer === 'customer'
        ? { title: `Waiting for ${other} to respond`, detail: `Request expires: ${timeLeft(order.expiresAt)}`, tone: 'amber', bucket: 'open' }
        : { title: 'New request: accept or decline', detail: `Respond within ${timeLeft(order.expiresAt).replace(' left', '')}`, tone: 'amber', bucket: 'new' };
    case 'declined':
      return { title: viewer === 'customer' ? `Declined by ${other}` : 'You declined this request', detail: order.declineReason || '', tone: 'red', bucket: 'closed' };
    case 'cancelled':
      if (order.kind === 'request') {
        return { title: viewer === 'customer' ? 'You cancelled this request' : `Cancelled by ${other}`, detail: '', tone: 'gray', bucket: 'closed' };
      }
      return {
        title: byMe ? 'You cancelled this booking' : `Cancelled by ${other}`,
        detail: order.cancellation?.note || '',
        tone: 'red',
        bucket: 'closed',
      };
    case 'expired':
      return { title: 'Expired: no response within 7 days', detail: '', tone: 'gray', bucket: 'closed' };
    case 'awaiting_confirmation':
      return viewer === 'customer'
        ? { title: 'Accepted: confirm the agreement to go ahead', detail: `${other} accepted your request`, tone: 'sky', bucket: 'action' }
        : { title: `Waiting for ${other} to confirm`, detail: 'You accepted this request', tone: 'sky', bucket: 'active' };
    case 'in_progress':
      return { title: `In progress · starts ${dayMonth(order.scheduledDate)}`, detail: viewer === 'customer' ? 'Mark it complete when the work is done' : '', tone: 'green', bucket: 'active' };
    case 'completed':
      return {
        title: `Completed ${shortDate(order.completedAt)}`,
        detail:
          viewer === 'customer'
            ? order.reviewByCustomer
              ? `You rated this ${order.reviewByCustomer.rating}/5`
              : 'How did it go? Leave a review'
            : order.reviewByCustomer
            ? `${other} rated this ${order.reviewByCustomer.rating}/5`
            : 'Awaiting customer review',
        tone: 'green',
        bucket: viewer === 'customer' && !order.reviewByCustomer ? 'action' : 'done',
      };
    default:
      return { title: order.status, detail: '', tone: 'gray', bucket: 'closed' };
  }
}

export const END_LABEL = { declined: 'Declined', cancelled: 'Cancelled', expired: 'Expired' };

export const shortRef = (id) => `#${String(id).slice(-8).toUpperCase()}`;
