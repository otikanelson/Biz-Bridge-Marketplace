import { compareVersions, listPrice, naira, timeAgo, timeLeft, whatsappNumber } from '../format';
import { artisanSchema, check, customerSchema } from '../validation';

const NOW = Date.UTC(2026, 0, 10);

describe('format', () => {
  it('writes naira and prices like the website', () => {
    expect(naira(1250000)).toBe('₦1,250,000');
    expect(naira(null)).toBeNull();
    expect(listPrice({ pricing: { type: 'categorized', categories: [{ name: 'a', price: 9000, duration: '1' }, { name: 'b', price: 5000, duration: '1' }] } })).toBe('From ₦5,000');
    expect(listPrice({ pricing: { type: 'negotiate' } })).toBe('Quote on request');
  });
  it('describes times', () => {
    expect(timeAgo(NOW - 30e3, NOW)).toBe('just now');
    expect(timeAgo(NOW - 864e5, NOW)).toBe('yesterday');
    expect(timeLeft(NOW + 864e5 * 1.5, NOW)).toBe('1 day');
    expect(timeLeft(NOW - 1, NOW)).toBe('expired');
  });
  it('compares versions by number', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareVersions('1.0', '1.0.0')).toBe(0);
  });
  it('makes WhatsApp numbers international', () => expect(whatsappNumber('0803 123 4567')).toBe('2348031234567'));
});

describe('validation', () => {
  const good = { fullName: 'Ada', email: 'ada@test.dev', username: 'ada_obi', password: 'secret1', confirmPassword: 'secret1' };
  it('accepts a good sign-up', () => expect(check(customerSchema, good)).toEqual({}));
  it('points at the field that is wrong', () => {
    expect(Object.keys(check(customerSchema, { ...good, username: 'a b', confirmPassword: 'x' }))).toContain('username');
    expect(check(customerSchema, { ...good, confirmPassword: 'nope' })).toEqual({ confirmPassword: 'Passwords don’t match.' });
    expect(check(artisanSchema, { ...good, contactName: 'A', businessName: 'B', contactPhone: '12', lga: 'Ikeja' })).toHaveProperty('contactPhone');
  });
});
