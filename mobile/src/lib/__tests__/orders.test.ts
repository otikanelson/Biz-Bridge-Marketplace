import type { Booking, ServiceRequest } from '@/types';
import { actionsFor, describe as describeOrder, fromBooking, fromRequest, mergeOrders, priceLabel } from '../orders';

const customer = { _id: 'c', fullName: 'Ada Obi' };
const artisan = { _id: 'a', businessName: 'Oko Woodworks' };
const base = { customer, artisan, service: null, createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-01-01T10:00:00Z' };
const request = (x: Partial<ServiceRequest> = {}) =>
  ({ ...base, _id: 'r1', message: 'A table', preferredDate: '2026-02-01', status: 'pending', expiresAt: new Date(Date.now() + 5 * 864e5 + 1000).toISOString(), ...x }) as ServiceRequest;
const booking = (x: Partial<Booking> = {}) =>
  ({ ...base, _id: 'b1', serviceRequest: 'r2', title: 'Table', scheduledDate: '2026-02-01', price: { pricingType: 'fixed', amount: 45000 }, status: 'awaiting_confirmation', timeline: [], ...x }) as Booking;
const ids = (o: ReturnType<typeof fromBooking>, v: 'customer' | 'artisan') => actionsFor(o, v).map((a) => a.id);

describe('orders', () => {
  it('shows a booked request only as its booking, newest first', () => {
    const list = mergeOrders([request(), request({ _id: 'r2', status: 'booked' })], [booking({ updatedAt: '2026-01-05T10:00:00Z' })]);
    expect(list.map((o) => o.key)).toEqual(['b-b1', 'r-r1']);
  });
  it('gives each side its own next step', () => {
    expect(ids(fromRequest(request()), 'customer')).toEqual(['message', 'cancelRequest']);
    expect(ids(fromRequest(request()), 'artisan')).toEqual(['accept', 'decline', 'message']);
    expect(ids(fromBooking(booking()), 'customer')[0]).toBe('confirm');
    expect(ids(fromBooking(booking()), 'artisan')).not.toContain('confirm');
    expect(ids(fromBooking(booking({ status: 'in_progress' })), 'artisan')).not.toContain('complete');
  });
  it('asks for a review once', () => {
    const review = { rating: 4, createdAt: '2026-01-03' };
    expect(ids(fromBooking(booking({ status: 'completed' })), 'customer')[0]).toBe('review');
    expect(ids(fromBooking(booking({ status: 'completed', reviews: { byCustomer: review } })), 'customer')).not.toContain('review');
  });
  it('words the status for the person reading it', () => {
    expect(describeOrder(fromRequest(request()), 'customer')).toMatchObject({ title: 'Waiting for Oko Woodworks to respond', detail: 'Request expires in 5 days', bucket: 'open' });
    const cancelled = fromBooking(booking({ status: 'cancelled', cancellation: { by: 'c' } }));
    expect(describeOrder(cancelled, 'customer').title).toBe('You cancelled this booking');
    expect(describeOrder(cancelled, 'artisan').title).toBe('Cancelled by Ada Obi');
  });
  it('labels prices that are still open', () => {
    expect(priceLabel(fromBooking(booking()))).toBe('₦45,000');
    expect(priceLabel(fromRequest(request()))).toBe('Quote on request');
  });
});
