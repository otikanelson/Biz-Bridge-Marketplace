import { describe, it, expect } from 'vitest';
import { buildPurgePlan } from './purgePlan.js';

describe('buildPurgePlan', () => {
  it('should return empty plan for empty input', () => {
    const plan = buildPurgePlan({ users: [], services: [], requests: [], bookings: [] });

    expect(plan.userIds).toEqual([]);
    expect(plan.serviceIds).toEqual([]);
    expect(plan.requestIds).toEqual([]);
    expect(plan.bookingIds).toEqual([]);
    expect(plan.affectedRealUsers).toEqual([]);
  });

  it('should include target users in plan', () => {
    const users = [
      { _id: 'user1', email: 'fake@test.com', role: 'artisan' },
      { _id: 'user2', email: 'real@test.com', role: 'customer' },
    ];

    const plan = buildPurgePlan({ users: [users[0]], services: [], requests: [], bookings: [] });

    expect(plan.userIds).toContain('user1');
    expect(plan.userIds).not.toContain('user2');
  });

  it('should cascade: fake artisan delete removes their services', () => {
    const fakeArtisan = { _id: 'fake-artisan', email: 'fake@test.com' };
    const service = { _id: 'service1', title: 'Wood Carving', artisan: 'fake-artisan' };
    const users = [fakeArtisan];
    const services = [service];

    const plan = buildPurgePlan({ users, services, requests: [], bookings: [] });

    expect(plan.userIds).toContain('fake-artisan');
    expect(plan.serviceIds).toContain('service1');
  });

  it('should cascade: fake services delete removes associated requests', () => {
    const fakeArtisan = { _id: 'fake-artisan', email: 'fake@test.com' };
    const service = { _id: 'service1', artisan: 'fake-artisan' };
    const request = { _id: 'request1', service: 'service1', customer: 'customer1', artisan: 'fake-artisan' };
    const users = [fakeArtisan];
    const services = [service];
    const requests = [request];

    const plan = buildPurgePlan({ users, services, requests, bookings: [] });

    expect(plan.serviceIds).toContain('service1');
    expect(plan.requestIds).toContain('request1');
  });

  it('should cascade: fake services/requests delete removes associated bookings', () => {
    const fakeArtisan = { _id: 'fake-artisan', email: 'fake@test.com' };
    const service = { _id: 'service1', artisan: 'fake-artisan' };
    const request = { _id: 'request1', service: 'service1', customer: 'customer1' };
    const booking = { _id: 'booking1', service: 'service1', serviceRequest: 'request1' };
    const users = [fakeArtisan];
    const services = [service];
    const requests = [request];
    const bookings = [booking];

    const plan = buildPurgePlan({ users, services, requests, bookings });

    expect(plan.bookingIds).toContain('booking1');
  });

  it('should identify real customer with fake artisan as affected', () => {
    const fakeArtisan = { _id: 'fake-artisan', email: 'fake@test.com' };
    const realCustomer = {
      _id: 'real-customer',
      email: 'real@test.com',
      bookingHistory: ['booking1'],
    };
    const booking = { _id: 'booking1', customer: 'real-customer', artisan: 'fake-artisan' };
    // Pass ALL users for context, so the function knows which are real vs target
    const allUsers = [fakeArtisan, realCustomer];
    const services = [];
    const requests = [];
    const bookings = [booking];

    // But only target the fake artisan
    const targetUsers = [fakeArtisan];
    const plan = buildPurgePlan({ users: targetUsers, services, requests, bookings, allUsers });

    expect(plan.userIds).toContain('fake-artisan');
    expect(plan.userIds).not.toContain('real-customer');
    expect(plan.bookingIds).toContain('booking1');
    expect(plan.affectedRealUsers).toContain('real-customer');
  });

  it('should track real user with services by fake artisan as affected', () => {
    const fakeArtisan = { _id: 'fake-artisan', email: 'fake@test.com' };
    const realCustomer = {
      _id: 'real-customer',
      email: 'real@test.com',
      savedArtisans: ['fake-artisan'],
    };
    // Pass all users for context
    const allUsers = [fakeArtisan, realCustomer];
    const targetUsers = [fakeArtisan];

    const plan = buildPurgePlan({ users: targetUsers, services: [], requests: [], bookings: [], allUsers });

    expect(plan.userIds).toContain('fake-artisan');
    expect(plan.affectedRealUsers).toContain('real-customer');
  });

  it('should leave unrelated real users untouched', () => {
    const fakeArtisan = { _id: 'fake-artisan', email: 'fake@test.com' };
    const realUser1 = {
      _id: 'real-user1',
      email: 'real1@test.com',
      bookingHistory: [],
      savedArtisans: [],
    };
    const realUser2 = {
      _id: 'real-user2',
      email: 'real2@test.com',
      bookingHistory: ['unrelated-booking'],
      savedArtisans: [],
    };
    const users = [fakeArtisan, realUser1, realUser2];

    const plan = buildPurgePlan({ users, services: [], requests: [], bookings: [] });

    expect(plan.affectedRealUsers).not.toContain('real-user1');
    expect(plan.affectedRealUsers).not.toContain('real-user2');
  });

  it('should handle multiple target users', () => {
    const fake1 = { _id: 'fake1', email: 'fake1@test.com' };
    const fake2 = { _id: 'fake2', email: 'fake2@test.com' };
    const service1 = { _id: 'service1', artisan: 'fake1' };
    const service2 = { _id: 'service2', artisan: 'fake2' };

    const plan = buildPurgePlan({ users: [fake1, fake2], services: [service1, service2], requests: [], bookings: [] });

    expect(plan.userIds).toContain('fake1');
    expect(plan.userIds).toContain('fake2');
    expect(plan.serviceIds).toContain('service1');
    expect(plan.serviceIds).toContain('service2');
  });

  it('should handle requests with fake customer', () => {
    const fakeCustomer = { _id: 'fake-customer', email: 'fake-cust@test.com', role: 'customer' };
    const request = { _id: 'request1', customer: 'fake-customer', artisan: 'real-artisan', service: 'service1' };

    const plan = buildPurgePlan({ users: [fakeCustomer], services: [], requests: [request], bookings: [] });

    expect(plan.userIds).toContain('fake-customer');
    expect(plan.requestIds).toContain('request1');
  });

  it('should handle booking with fake customer or artisan', () => {
    const fakeCustomer = { _id: 'fake-customer', email: 'fake-cust@test.com' };
    const booking1 = { _id: 'booking1', customer: 'fake-customer', artisan: 'real-artisan' };
    const booking2 = { _id: 'booking2', customer: 'real-customer', artisan: 'fake-customer' };

    const plan = buildPurgePlan({ users: [fakeCustomer], services: [], requests: [], bookings: [booking1, booking2] });

    expect(plan.bookingIds).toContain('booking1');
    expect(plan.bookingIds).toContain('booking2');
  });
});
