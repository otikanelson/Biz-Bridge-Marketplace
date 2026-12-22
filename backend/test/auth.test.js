import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestApp, stopTestApp, auth, signUp } from './helpers.js';
import User from '../src/models/user.js';

let api;
beforeAll(async () => { api = await startTestApp(); });
afterAll(stopTestApp);

describe('email verification', () => {
  it('sends a code to the demo inbox and only the owner can read it', async () => {
    const a = await signUp(api, 'customer', { verify: false });
    const b = await signUp(api, 'customer', { verify: false });
    expect(a.user.isEmailVerified).toBe(false);

    const inboxA = await api.get('/api/demo-inbox').set(auth(a.token));
    expect(inboxA.body.messages).toHaveLength(1);
    expect(inboxA.body.messages[0].to).toBe(a.user.email);

    const inboxB = await api.get('/api/demo-inbox').set(auth(b.token));
    expect(inboxB.body.messages.every((m) => m.to === b.user.email)).toBe(true);
  });

  it('rejects a wrong code, accepts the right one and stores only a hash', async () => {
    const { token, user } = await signUp(api, 'customer', { verify: false });
    const wrong = await api.post('/api/auth/verify-email').set(auth(token)).send({ code: '000000' });
    // (a 1-in-a-million chance the real code is 000000 is acceptable for a test)
    expect(wrong.status).toBe(400);
    expect(wrong.body.code).toBe('CODE_INVALID');

    const stored = await User.findById(user._id).select('+emailVerification.codeHash');
    expect(stored.emailVerification.codeHash).toMatch(/^[a-f0-9]{64}$/);

    const inbox = await api.get('/api/demo-inbox').set(auth(token));
    const code = inbox.body.messages[0].text.match(/\b\d{6}\b/)[0];
    const ok = await api.post('/api/auth/verify-email').set(auth(token)).send({ code });
    expect(ok.status).toBe(200);
    expect(ok.body.user.isEmailVerified).toBe(true);
  });

  it('enforces the resend cooldown', async () => {
    const { token } = await signUp(api, 'customer', { verify: false });
    const res = await api.post('/api/auth/resend-verification').set(auth(token));
    expect(res.status).toBe(429);
    expect(res.body.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('blocks unverified customers from sending requests', async () => {
    const { token } = await signUp(api, 'customer', { verify: false });
    const res = await api.post('/api/service-requests').set(auth(token)).send({});
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
  });
});

describe('demo customer', () => {
  it('logs in with one click, already verified', async () => {
    const res = await api.post('/api/auth/demo-login');
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ isDemo: true, isEmailVerified: true, role: 'customer' });
  });

  it("can't be opened with a password or edit its profile", async () => {
    const { body } = await api.post('/api/auth/demo-login');
    const pw = await api.post('/api/auth/login').send({ email: body.user.email, password: 'anything' });
    expect(pw.status).toBe(403);
    expect(pw.body.code).toBe('DEMO_ACCOUNT');

    const edit = await api.put('/api/users/me/profile').set(auth(body.token)).send({ fullName: 'Vandal' });
    expect(edit.status).toBe(403);
    expect(edit.body.code).toBe('DEMO_READ_ONLY');
  });
});

describe('profile updates', () => {
  it('ignores protected fields', async () => {
    const { token, user } = await signUp(api, 'artisan');
    const res = await api
      .put('/api/users/me/profile')
      .set(auth(token))
      .send({ businessName: 'New Name', role: 'admin', emailVerifiedAt: null, featured: { isFeatured: true }, analytics: { averageRating: 5 } });
    expect(res.status).toBe(200);
    const fresh = await User.findById(user._id);
    expect(fresh.businessName).toBe('New Name');
    expect(fresh.role).toBe('artisan');
    expect(fresh.emailVerifiedAt).not.toBeNull();
    expect(fresh.featured.isFeatured).toBe(false);
    expect(fresh.analytics.averageRating).toBe(0);
  });
});
