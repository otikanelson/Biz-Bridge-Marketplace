// Spins up an in-memory MongoDB and the Express app for integration tests.
// Set MONGOMS_SYSTEM_BINARY to use a locally installed mongod instead of downloading one.
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo;

export async function startTestApp() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret';
  process.env.MAIL_PROVIDER = 'demo';
  process.env.DEMO_LOGIN_ENABLED = 'true';
  process.env.EMAIL_VERIFICATION = 'required';

  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const { createApp } = await import('../src/app.js');
  return request(createApp({ connect: false }));
}

export async function stopTestApp() {
  await mongoose.disconnect();
  await mongo?.stop();
}

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

/** Reads the latest code from the user's demo inbox and verifies the account. */
export async function verifyViaInbox(api, token) {
  const inbox = await api.get('/api/demo-inbox').set(auth(token));
  const code = inbox.body.messages[0].text.match(/\b\d{6}\b/)[0];
  return api.post('/api/auth/verify-email').set(auth(token)).send({ code });
}

let counter = 0;
export async function signUp(api, role, { verify = true } = {}) {
  counter += 1;
  const body =
    role === 'customer'
      ? { email: `customer${counter}@test.dev`, username: `customer${counter}`, password: 'secret123', fullName: `Customer ${counter}` }
      : {
          email: `artisan${counter}@test.dev`,
          username: `artisan${counter}`,
          password: 'secret123',
          contactName: `Artisan ${counter}`,
          businessName: `Workshop ${counter}`,
          contactPhone: '+2348000000000',
          lga: 'Ikeja',
        };
  const res = await api.post(`/api/auth/register/${role}`).send(body);
  if (res.status !== 201) throw new Error(`signup failed: ${JSON.stringify(res.body)}`);
  if (verify) await verifyViaInbox(api, res.body.token);
  return { token: res.body.token, user: res.body.user };
}
