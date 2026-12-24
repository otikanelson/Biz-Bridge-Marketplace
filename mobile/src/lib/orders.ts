// Turns service requests and bookings into one "order" shape, so both dashboards show them in a
// single list with consistent wording. Port of the website's components/dashboard/orders.js.
import type { Booking, BookingReview, BookingStatus, JobLocation, Person, PricingType, RequestStatus, Service, ServiceRequest } from '@/types';
import { artisanName, customerName, dayMonth, naira, shortDate, timeLeft } from './format';

export type Viewer = 'customer' | 'artisan';
export type Tone = 'amber' | 'sky' | 'green' | 'red' | 'gray';
export type Bucket = 'action' | 'open' | 'new' | 'active' | 'done' | 'closed';
export type ActionId =
  | 'confirm' | 'complete' | 'review' | 'accept' | 'decline' | 'agreement' | 'cancelRequest' | 'cancelBooking' | 'again' | 'message';

export const STAGES = ['Requested', 'Accepted', 'Confirmed', 'Completed'];

export interface Order {
  key: string;
  kind: 'request' | 'booking';
  id: string;
  requestId: string; // the chat thread
  status: RequestStatus | BookingStatus;
  stage: number;
  ended: boolean;
  placedAt: string;
  updatedAt: string;
  title: string;
  service: Service | null;
  artisan: Person | null;
  customer: Person | null;
  amount?: number | null;
  pricingType?: PricingType;
  tier?: string | null;
  budget?: number | null;
  scheduledDate: string;
  completedAt?: string;
  duration?: string;
  location?: JobLocation;
  message?: string;
  artisanMessage?: string;
  expiresAt?: string;
  declineReason?: string;
  reviewByCustomer?: BookingReview;
  reviewByArtisan?: BookingReview;
  cancellation?: Booking['cancellation'];
}

export function fromRequest(r: ServiceRequest): Order {
  return {
    key: `r-${r._id}`,
    kind: 'request',
    id: r._id,
    requestId: r._id,
    status: r.status,
    stage: 0,
    ended: r.status !== 'pending' && r.status !== 'booked',
    placedAt: r.createdAt,
    updatedAt: r.updatedAt,
    title: r.service?.title ?? 'Service no longer listed',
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

const BOOKING_STAGE: Partial<Record<BookingStatus, number>> = { awaiting_confirmation: 1, in_progress: 2, completed: 3 };

export function fromBooking(b: Booking): Order {
  return {
    key: `b-${b._id}`,
    kind: 'booking',
    id: b._id,
    requestId: b.serviceRequest,
    status: b.status,
    stage: BOOKING_STAGE[b.status] ?? (b.agreement?.customerAcceptedAt ? 2 : 1),
    ended: b.status === 'cancelled',
    placedAt: b.createdAt,
    updatedAt: b.updatedAt,
    title: b.service?.title ?? b.title,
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

/** Merge requests and bookings, newest activity first; a booked request is represented by its booking. */
export const mergeOrders = (requests: ServiceRequest[], bookings: Booking[]) =>
  [...requests.filter((r) => r.status !== 'booked').map(fromRequest), ...bookings.map(fromBooking)].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

export const priceLabel = (o: Order) =>
  naira(o.amount) ?? (o.kind === 'request' ? 'Quote on request' : 'To agree in person');

/** Headline, tone and filter bucket for an order, from the viewer's side. */
export function describe(o: Order, viewer: Viewer): { title: string; detail: string; tone: Tone; bucket: Bucket } {
  const mine = viewer === 'customer';
  const other = mine ? artisanName(o.artisan) : customerName(o.customer);
  switch (o.status) {
    case 'pending':
      return mine
        ? { title: `Waiting for ${other} to respond`, detail: `Request expires in ${timeLeft(o.expiresAt)}`, tone: 'amber', bucket: 'open' }
        : { title: 'New request: accept or decline', detail: `Respond within ${timeLeft(o.expiresAt)}`, tone: 'amber', bucket: 'new' };
    case 'booked':
      return { title: 'Accepted', detail: '', tone: 'green', bucket: 'active' };
    case 'declined':
      return { title: mine ? `Declined by ${other}` : 'You declined this request', detail: o.declineReason ?? '', tone: 'red', bucket: 'closed' };
    case 'cancelled': {
      if (o.kind === 'request') {
        return { title: mine ? 'You cancelled this request' : `Cancelled by ${other}`, detail: '', tone: 'gray', bucket: 'closed' };
      }
      const byMe = !!o.cancellation?.by && o.cancellation.by === (mine ? o.customer?._id : o.artisan?._id);
      return { title: byMe ? 'You cancelled this booking' : `Cancelled by ${other}`, detail: o.cancellation?.note ?? '', tone: 'red', bucket: 'closed' };
    }
    case 'expired':
      return { title: 'Expired: no response within 7 days', detail: '', tone: 'gray', bucket: 'closed' };
    case 'awaiting_confirmation':
      return mine
        ? { title: 'Accepted: confirm the agreement to go ahead', detail: `${other} accepted your request`, tone: 'sky', bucket: 'action' }
        : { title: `Waiting for ${other} to confirm`, detail: 'You accepted this request', tone: 'sky', bucket: 'active' };
    case 'in_progress':
      return { title: `In progress · starts ${dayMonth(o.scheduledDate)}`, detail: mine ? 'Mark it complete when the work is done' : '', tone: 'green', bucket: 'active' };
    case 'completed': {
      const r = o.reviewByCustomer;
      const detail = mine
        ? r ? `You rated this ${r.rating}/5` : 'How did it go? Leave a review'
        : r ? `${other} rated this ${r.rating}/5` : 'Awaiting customer review';
      return { title: `Completed ${shortDate(o.completedAt)}`, detail, tone: 'green', bucket: mine && !r ? 'action' : 'done' };
    }
  }
}

export const END_LABEL: Record<string, string> = { declined: 'Declined', cancelled: 'Cancelled', expired: 'Expired' };
export const shortRef = (id: string) => `#${id.slice(-8).toUpperCase()}`;

export type Action = { id: ActionId; label: string; variant: 'primary' | 'outline' | 'danger' };

/** What this person can do with this order right now, most important first. */
export function actionsFor(o: Order, viewer: Viewer): Action[] {
  const a: Action[] = [];
  const mine = viewer === 'customer';
  if (mine) {
    if (o.status === 'awaiting_confirmation') a.push({ id: 'confirm', label: 'Confirm agreement', variant: 'primary' });
    if (o.status === 'in_progress') a.push({ id: 'complete', label: 'Mark as complete', variant: 'primary' });
    if (o.status === 'completed' && !o.reviewByCustomer) a.push({ id: 'review', label: 'Write a review', variant: 'primary' });
  } else {
    if (o.status === 'pending') {
      a.push({ id: 'accept', label: 'Accept request', variant: 'primary' }, { id: 'decline', label: 'Decline', variant: 'outline' });
    }
    if (o.status === 'completed' && !o.reviewByArtisan) a.push({ id: 'review', label: 'Review customer', variant: 'outline' });
  }
  if (['pending', 'awaiting_confirmation', 'in_progress', 'completed'].includes(o.status)) a.push({ id: 'message', label: 'Message', variant: 'outline' });
  if (o.kind === 'booking') a.push({ id: 'agreement', label: 'View agreement', variant: 'outline' });
  if (mine && ['completed', 'declined', 'expired', 'cancelled'].includes(o.status) && o.service) {
    a.push({ id: 'again', label: o.status === 'completed' ? 'Book again' : 'Request again', variant: 'outline' });
  }
  if (mine && o.status === 'pending') a.push({ id: 'cancelRequest', label: 'Cancel request', variant: 'danger' });
  if (o.status === 'awaiting_confirmation' || o.status === 'in_progress') a.push({ id: 'cancelBooking', label: 'Cancel booking', variant: 'danger' });
  return a;
}
