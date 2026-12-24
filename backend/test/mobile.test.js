// Endpoints added for the mobile app.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { startTestApp, stopTestApp, auth, signUp } from './helpers.js';
import Service from '../src/models/service.js';
import Booking from '../src/models/booking.js';
import User from '../src/models/user.js';
import ServiceRequest from '../src/models/serviceRequest.js';
import Message from '../src/models/message.js';
import { hashCode } from '../src/services/emailVerification.js';
import { sign, cloudinaryConfig, CloudinaryStorage } from '../src/middleware/cloudStorage.js';

let api, customer, artisan, service;
const tomorrow = () => new Date(Date.now() + 864e5).toISOString();
const makeService = (a, extra = {}) =>
  Service.create({
    artisan: a.user._id, title: 'Oak table', description: 'Solid wood', category: 'Woodworking',
    pricing: { type: 'fixed', basePrice: 90000, baseDuration: '2 weeks' }, ...extra,
  });
const order = async (c, s) => {
  const res = await api.post('/api/service-requests').set(auth(c.token))
    .send({ serviceId: s._id, message: 'Please build me a table', preferredDate: tomorrow(), location: { lga: 'Ikeja', address: '12 Secret Street' } });
  expect(res.status).toBe(201);
  return res.body.request;
};
const accept = (a, id) => api.post(`/api/service-requests/${id}/accept`).set(auth(a.token)).send({});

beforeAll(async () => {
  api = await startTestApp();
  customer = await signUp(api, 'customer');
  artisan = await signUp(api, 'artisan');
  service = await makeService(artisan);
});
afterAll(stopTestApp);

describe('notifications', () => {
  it('tells each side what the other did, and tracks unread', async () => {
    const r = await order(customer, service);
    const forArtisan = await api.get('/api/notifications').set(auth(artisan.token));
    expect(forArtisan.body.notifications[0]).toMatchObject({ type: 'request_new', data: { requestId: r._id } });
    expect(forArtisan.body.unread).toBe(1);

    const booking = (await accept(artisan, r._id)).body.booking;
    const forCustomer = await api.get('/api/notifications').set(auth(customer.token));
    expect(forCustomer.body.notifications[0]).toMatchObject({ type: 'booking_accepted', data: { bookingId: booking._id } });

    await api.post(`/api/bookings/${booking._id}/confirm`).set(auth(customer.token));
    await api.post(`/api/bookings/${booking._id}/complete`).set(auth(customer.token));
    await api.post(`/api/bookings/${booking._id}/review`).set(auth(customer.token)).send({ rating: 5, comment: 'Lovely work' });
    const types = (await api.get('/api/notifications').set(auth(artisan.token))).body.notifications.map((n) => n.type);
    expect(types).toEqual(expect.arrayContaining(['booking_confirmed', 'booking_completed', 'review_new']));

    await api.post('/api/notifications/read').set(auth(artisan.token)).send({});
    expect((await api.get('/api/notifications/unread-count').set(auth(artisan.token))).body.notifications).toBe(0);
    expect((await api.get('/api/notifications/unread-count').set(auth(customer.token))).body.notifications).toBe(1);
  });

  it('moves a phone to whoever logged in last and never exposes push tokens', async () => {
    const token = 'ExponentPushToken[abc123]';
    expect((await api.post('/api/notifications/devices').set(auth(customer.token)).send({ token: 'nope' })).status).toBe(400);
    await api.post('/api/notifications/devices').set(auth(customer.token)).send({ token, platform: 'android' });
    await api.post('/api/notifications/devices').set(auth(artisan.token)).send({ token, platform: 'android' });
    expect((await User.findById(customer.user._id).select('+pushTokens')).pushTokens).toHaveLength(0);
    expect((await User.findById(artisan.user._id).select('+pushTokens')).pushTokens).toHaveLength(1);
    const me = await api.get('/api/users/me/profile').set(auth(artisan.token));
    expect(me.body.user.pushTokens).toBeUndefined();
    await api.delete('/api/notifications/devices').set(auth(artisan.token)).send({ token });
    expect((await User.findById(artisan.user._id).select('+pushTokens')).pushTokens).toHaveLength(0);
  });
});

describe('reviews', () => {
  it('are public, with the reviewer shortened to a first name and initial', async () => {
    for (const url of [`/api/services/${service._id}/reviews`, `/api/users/${artisan.user._id}/reviews`]) {
      const { body, status } = await api.get(url);
      expect(status).toBe(200);
      expect(body).toMatchObject({ total: 1, average: 5 });
      expect(body.breakdown['5']).toBe(1);
      expect(body.reviews[0].comment).toBe('Lovely work');
      expect(body.reviews[0].author.name).toMatch(/^Customer \d\.$/);
    }
  });
});

describe('favourites', () => {
  it('saves and removes services and artisans', async () => {
    const h = auth(customer.token);
    await api.post('/api/favourites/add').set(h).send({ serviceId: service._id });
    await api.post('/api/favourites/add').set(h).send({ serviceId: service._id });
    const added = await api.post('/api/favourites/add').set(h).send({ artisanId: artisan.user._id });
    expect(added.body).toMatchObject({ serviceIds: [service._id.toString()], artisanIds: [artisan.user._id] });
    const list = await api.get('/api/favourites').set(h);
    expect(list.body.services[0]).toMatchObject({ title: 'Oak table', displayPrice: '₦90,000' });
    expect(list.body.artisans).toHaveLength(1);
    const removed = await api.post('/api/favourites/remove').set(h).send({ serviceId: service._id });
    expect(removed.body.serviceIds).toEqual([]);
    expect((await api.post('/api/favourites/add').set(h).send({})).status).toBe(400);
  });
});

describe('messages', () => {
  it('lets the two parties chat, keeps others out and closes with the request', async () => {
    const r = await order(customer, service);
    const url = `/api/messages/${r._id}`;
    expect((await api.post(url).set(auth(customer.token)).send({ text: '   ' })).status).toBe(400);
    expect((await api.post(url).set(auth(customer.token)).send({ text: 'Can you use mahogany?' })).status).toBe(201);

    const threads = (await api.get('/api/messages').set(auth(artisan.token))).body.threads;
    expect(threads[0]).toMatchObject({ requestId: r._id, unread: 1, lastMessage: { text: 'Can you use mahogany?', fromMe: false } });
    const open = await api.get(url).set(auth(artisan.token));
    expect(open.body.messages).toHaveLength(1);
    expect(open.body.thread.closedReason).toBeNull();
    expect((await api.get('/api/messages').set(auth(artisan.token))).body.threads[0].unread).toBe(0);

    const outsider = await signUp(api, 'customer');
    expect((await api.get(url).set(auth(outsider.token))).status).toBe(403);
    expect((await api.post(url).set(auth(outsider.token)).send({ text: 'hi' })).status).toBe(403);

    await api.post(`/api/service-requests/${r._id}/decline`).set(auth(artisan.token)).send({});
    const closed = await api.post(url).set(auth(customer.token)).send({ text: 'hello?' });
    expect(closed.status).toBe(409);
    expect(closed.body.code).toBe('CHAT_CLOSED');
  });
});

describe('reporting and blocking', () => {
  it('records one report per target', async () => {
    const send = (reason) => api.post('/api/reports').set(auth(customer.token)).send({ targetType: 'service', targetId: service._id, reason });
    expect((await send('spam')).status).toBe(201);
    expect((await send('scam')).status).toBe(201);
    expect((await send('because')).status).toBe(400);
  });

  it('stops a blocked customer from sending requests', async () => {
    const pest = await signUp(api, 'customer');
    await api.post(`/api/users/${pest.user._id}/block`).set(auth(artisan.token));
    const res = await api.post('/api/service-requests').set(auth(pest.token)).send({ serviceId: service._id, message: 'hello there', preferredDate: tomorrow(), location: { lga: 'Ikeja' } });
    expect(res.status).toBe(403);
    expect((await api.get('/api/users/me/blocked').set(auth(artisan.token))).body.users).toHaveLength(1);
    await api.delete(`/api/users/${pest.user._id}/block`).set(auth(artisan.token));
    await order(pest, service);
  });
});

describe('sessions and passwords', () => {
  it('renews a session', async () => {
    const res = await api.post('/api/auth/refresh').set(auth(customer.token));
    expect(res.status).toBe(200);
    expect((await api.get('/api/auth/me').set(auth(res.body.token))).status).toBe(200);
  });

  it('changing the password logs out older sessions but not this one', async () => {
    const u = await signUp(api, 'customer');
    const change = (currentPassword) => api.post('/api/auth/change-password').set(auth(u.token)).send({ currentPassword, newPassword: 'brandnew1' });
    expect((await change('wrong')).body.code).toBe('WRONG_PASSWORD');
    await new Promise((r) => setTimeout(r, 1100)); // JWT timestamps are whole seconds
    const ok = await change('secret123');
    expect(ok.status).toBe(200);
    expect((await api.get('/api/auth/me').set(auth(u.token))).status).toBe(401);
    expect((await api.get('/api/auth/me').set(auth(ok.body.token))).status).toBe(200);
    expect((await api.post('/api/auth/login').send({ email: u.user.email, password: 'brandnew1' })).status).toBe(200);
  });

  it('hides password reset in demo-mail mode', async () => {
    expect((await api.get('/api/meta/auth')).body.passwordResetEnabled).toBe(false);
    expect((await api.post('/api/auth/forgot-password').send({ email: customer.user.email })).body.code).toBe('RESET_UNAVAILABLE');
  });

  it('resets a password with a code when real mail is on', async () => {
    const u = await signUp(api, 'customer');
    process.env.MAIL_PROVIDER = 'console';
    try {
      const known = await api.post('/api/auth/forgot-password').send({ email: u.user.email });
      const unknown = await api.post('/api/auth/forgot-password').send({ email: 'nobody@test.dev' });
      expect(known.body).toEqual(unknown.body);
      await User.updateOne({ _id: u.user._id }, { $set: { 'passwordReset.codeHash': hashCode('123456') } });
      const reset = (code) => api.post('/api/auth/reset-password').send({ email: u.user.email, code, password: 'another1' });
      expect((await reset('654321')).status).toBe(400);
      expect((await reset('123456')).status).toBe(200);
      expect((await reset('123456')).status).toBe(400); // single use
      expect((await api.post('/api/auth/login').send({ email: u.user.email, password: 'another1' })).status).toBe(200);
    } finally {
      process.env.MAIL_PROVIDER = 'demo';
    }
  });
});

describe('account deletion', () => {
  it('wipes a customer, cancels open work and keeps a redacted record for the artisan', async () => {
    const c = await signUp(api, 'customer');
    const done = (await accept(artisan, (await order(c, service))._id)).body.booking._id;
    await api.post(`/api/bookings/${done}/confirm`).set(auth(c.token));
    const pending = await order(c, await makeService(artisan, { title: 'Stool' }));
    await api.post(`/api/messages/${pending._id}`).set(auth(c.token)).send({ text: 'my number is 0803' });

    expect((await api.delete('/api/users/me').set(auth(c.token)).send({ password: 'nope' })).status).toBe(400);
    expect((await api.delete('/api/users/me').set(auth(c.token)).send({ password: 'secret123' })).status).toBe(200);

    expect((await api.get('/api/auth/me').set(auth(c.token))).status).toBe(401);
    expect((await api.post('/api/auth/login').send({ email: c.user.email, password: 'secret123' })).status).toBe(401);
    const shell = await User.findById(c.user._id);
    expect(shell).toMatchObject({ fullName: 'Deleted user', isActive: false });
    expect(shell.email).not.toContain('customer');

    const booking = await Booking.findById(done);
    expect(booking.status).toBe('cancelled');
    expect(booking.location.address).toBeUndefined();
    expect(booking.agreement.text).toContain('Customer: Deleted user');
    expect(booking.agreement.text).not.toContain('Secret Street');
    expect((await ServiceRequest.findById(pending._id)).status).toBe('cancelled');
    expect(await Message.countDocuments({ sender: c.user._id })).toBe(0);
    // the email can be used again
    expect((await api.post('/api/auth/register/customer').send({ email: c.user.email, username: c.user.username, password: 'secret123' })).status).toBe(201);
  });

  it('removes an artisan and their listings', async () => {
    const a = await signUp(api, 'artisan');
    const s = await makeService(a, { title: 'Gone soon' });
    await order(customer, s);
    expect((await api.delete('/api/users/me').set(auth(a.token)).send({ password: 'secret123' })).status).toBe(200);
    expect((await api.get(`/api/services/${s._id}`)).status).toBe(404);
    expect((await api.get(`/api/users/${a.user._id}`)).status).toBe(404);
    const mine = await api.get('/api/service-requests/mine?status=declined').set(auth(customer.token));
    expect(mine.body.requests[0].artisanResponse.declineReason).toMatch(/closed/);
  });

  it("isn't available to the shared demo account", async () => {
    const { body } = await api.post('/api/auth/demo-login');
    expect((await api.delete('/api/users/me').set(auth(body.token)).send({ password: 'x' })).body.code).toBe('DEMO_READ_ONLY');
  });
});

describe('app config', () => {
  it('is public', async () => {
    expect((await api.get('/api/meta/app')).body).toMatchObject({ minVersion: '1.0.0', maintenance: false });
  });
});

describe('cloudinary storage', () => {
  it('signs and uploads, returning the https URL as the path', async () => {
    // Example from Cloudinary's documentation
    expect(sign({ eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop', public_id: 'sample_image', timestamp: 1315060510 }, 'abcd')).toBe('bfd09f95f331f558cbd1320e67aa8d488770583e');
    process.env.CLOUDINARY_URL = 'cloudinary://key:secret@demo';
    expect(cloudinaryConfig()).toEqual({ key: 'key', secret: 'secret', cloud: 'demo' });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ secure_url: 'https://res.cloudinary.com/demo/x.jpg', bytes: 3 })));
    const { Readable } = await import('stream');
    const file = { stream: Readable.from([Buffer.from('abc')]), mimetype: 'image/jpeg' };
    const info = await new Promise((ok, no) => new CloudinaryStorage('profiles')._handleFile({}, file, (e, i) => (e ? no(e) : ok(i))));
    expect(info.path).toBe('https://res.cloudinary.com/demo/x.jpg');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.cloudinary.com/v1_1/demo/image/upload');
    fetchMock.mockRestore();
    delete process.env.CLOUDINARY_URL;
  });
});
