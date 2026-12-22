import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestApp, stopTestApp, auth, signUp } from './helpers.js';
import Service from '../src/models/service.js';
import Booking from '../src/models/booking.js';
import ServiceRequest from '../src/models/serviceRequest.js';

let api;
let customer;
let artisan;
let fixedService;
let negotiableService;

const tomorrow = () => new Date(Date.now() + 24 * 3600 * 1000).toISOString();
const sendRequest = (service, extra = {}) =>
  api
    .post('/api/service-requests')
    .set(auth(customer.token))
    .send({ serviceId: service._id, message: 'Please build me a table', preferredDate: tomorrow(), location: { lga: 'Ikeja' }, ...extra });

beforeAll(async () => {
  api = await startTestApp();
  customer = await signUp(api, 'customer');
  artisan = await signUp(api, 'artisan');
  fixedService = await Service.create({
    artisan: artisan.user._id,
    title: 'Dining table',
    description: 'Solid wood',
    category: 'Woodworking',
    pricing: { type: 'fixed', basePrice: 150000, baseDuration: '2 weeks' },
    locations: [{ name: 'Ikeja', lga: 'Ikeja', type: 'lga' }],
  });
  negotiableService = await Service.create({
    artisan: artisan.user._id,
    title: 'Custom ceramics',
    description: 'Made to order',
    category: 'Pottery & Ceramics',
    pricing: { type: 'negotiate' },
  });
});
afterAll(stopTestApp);

describe('request → booking → completion', () => {
  it('runs the full happy path and updates ratings', async () => {
    const created = await sendRequest(fixedService);
    expect(created.status).toBe(201);
    expect(created.body.request.status).toBe('pending');
    expect(created.body.request.listedPrice).toBe(150000);

    const inbox = await api.get('/api/service-requests/inbox').set(auth(artisan.token));
    expect(inbox.body.requests.map((r) => r._id)).toContain(created.body.request._id);

    const accepted = await api
      .post(`/api/service-requests/${created.body.request._id}/accept`)
      .set(auth(artisan.token))
      .send({ message: 'Happy to help', quotedPrice: 1 }); // quote is ignored for fixed prices
    expect(accepted.status).toBe(200);
    const bookingId = accepted.body.booking._id;
    expect(accepted.body.booking.status).toBe('awaiting_confirmation');
    expect(accepted.body.booking.price.amount).toBe(150000);
    expect(accepted.body.booking.agreement.text).toMatch(/not a legal document/i);

    const confirmed = await api.post(`/api/bookings/${bookingId}/confirm`).set(auth(customer.token));
    expect(confirmed.body.booking.status).toBe('in_progress');

    const done = await api.post(`/api/bookings/${bookingId}/complete`).set(auth(customer.token));
    expect(done.body.booking.status).toBe('completed');

    const review = await api.post(`/api/bookings/${bookingId}/review`).set(auth(customer.token)).send({ rating: 4, comment: 'Great' });
    expect(review.status).toBe(200);

    const service = await Service.findById(fixedService._id);
    expect(service.ratings).toMatchObject({ average: 4, count: 1 });

    const summary = await api.get('/api/dashboard/summary').set(auth(artisan.token));
    expect(summary.body.rating).toEqual({ average: 4, count: 1 });
    expect(summary.body.counts.bookings.completed).toBe(1);
  });

  it('uses the artisan quote for negotiable services', async () => {
    const created = await sendRequest(negotiableService, { budget: 30000 });
    const accepted = await api
      .post(`/api/service-requests/${created.body.request._id}/accept`)
      .set(auth(artisan.token))
      .send({ quotedPrice: 42000, estimatedDuration: '10 days' });
    expect(accepted.body.booking.price).toMatchObject({ pricingType: 'negotiate', amount: 42000 });
    expect(accepted.body.booking.duration).toBe('10 days');
  });

  it("can't be accepted twice", async () => {
    const created = await sendRequest(fixedService);
    const id = created.body.request._id;
    const [a, b] = await Promise.all([
      api.post(`/api/service-requests/${id}/accept`).set(auth(artisan.token)).send({}),
      api.post(`/api/service-requests/${id}/accept`).set(auth(artisan.token)).send({}),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(await Booking.countDocuments({ serviceRequest: id })).toBe(1);
  });

  it('lets the artisan decline and the customer cancel pending requests', async () => {
    const r1 = await sendRequest(negotiableService);
    const declined = await api.post(`/api/service-requests/${r1.body.request._id}/decline`).set(auth(artisan.token)).send({ reason: 'Fully booked' });
    expect(declined.body.request.status).toBe('declined');

    const r2 = await sendRequest(negotiableService);
    const cancelled = await api.post(`/api/service-requests/${r2.body.request._id}/cancel`).set(auth(customer.token));
    expect(cancelled.body.request.status).toBe('cancelled');
  });

  it('marks stale requests as expired instead of deleting them', async () => {
    const created = await sendRequest(fixedService);
    await ServiceRequest.updateOne({ _id: created.body.request._id }, { expiresAt: new Date(Date.now() - 1000) });
    const res = await api.get(`/api/service-requests/${created.body.request._id}`).set(auth(customer.token));
    expect(res.body.request.status).toBe('expired');
  });

  it('still completes bookings whose scheduled date has passed', async () => {
    const created = await sendRequest(fixedService);
    const accepted = await api.post(`/api/service-requests/${created.body.request._id}/accept`).set(auth(artisan.token)).send({});
    const id = accepted.body.booking._id;
    await api.post(`/api/bookings/${id}/confirm`).set(auth(customer.token));
    await Booking.updateOne({ _id: id }, { scheduledDate: new Date('2020-01-01') });
    const done = await api.post(`/api/bookings/${id}/complete`).set(auth(customer.token));
    expect(done.status).toBe(200);
  });

  it("keeps other people's bookings private and validates cancellation reasons", async () => {
    const outsider = await signUp(api, 'customer');
    const created = await sendRequest(fixedService);
    const accepted = await api.post(`/api/service-requests/${created.body.request._id}/accept`).set(auth(artisan.token)).send({});
    const id = accepted.body.booking._id;

    expect((await api.get(`/api/bookings/${id}`).set(auth(outsider.token))).status).toBe(403);
    expect((await api.post(`/api/bookings/${id}/cancel`).set(auth(customer.token)).send({ reason: 'nope' })).status).toBe(400);
    const ok = await api.post(`/api/bookings/${id}/cancel`).set(auth(artisan.token)).send({ reason: 'schedule_conflict' });
    expect(ok.body.booking.status).toBe('cancelled');
  });
});

describe('browsing', () => {
  it('searches by text and sorts by price across pricing models', async () => {
    const res = await api.get('/api/services?search=table&sort=price_low');
    expect(res.body.services.map((s) => s.title)).toEqual(['Dining table']);
    expect(res.body.services[0].displayPrice).toBe('₦150,000');
  });
});
