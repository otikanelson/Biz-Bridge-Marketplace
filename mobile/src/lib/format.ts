// Formatting shared by cards, dashboards and forms (the website's utils/format.js).
import type { Person, PricingType, RailService, Service } from '@/types';
import { API_BASE_URL } from './config';

// Written by hand because Intl support differs between JS engines.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
type DateLike = string | number | Date | null | undefined;

export const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const naira = (n?: number | null) => (n === null || n === undefined ? null : `₦${thousands(n)}`);

export function shortDate(d: DateLike) {
  if (!d) return '—';
  const x = new Date(d);
  return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
}
export function dayMonth(d: DateLike) {
  if (!d) return '—';
  const x = new Date(d);
  return `${DAYS[x.getDay()]}, ${x.getDate()} ${MONTHS[x.getMonth()]}`;
}
export function clock(d: DateLike) {
  const x = new Date(d ?? 0);
  return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
}
export const monthYear = (d: DateLike) => {
  const x = new Date(d ?? 0);
  return `${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
};
/** YYYY-MM-DD in local time, the format the API expects for dates. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const sameDay = (a: DateLike, b: DateLike) => !!a && !!b && isoDay(new Date(a)) === isoDay(new Date(b));

export function timeAgo(d: DateLike, now = Date.now()) {
  if (!d) return '';
  const s = Math.round((now - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days === 1) return 'yesterday';
  return days < 30 ? `${days} days ago` : shortDate(d);
}
export function timeLeft(d: DateLike, now = Date.now()) {
  if (!d) return '';
  const ms = new Date(d).getTime() - now;
  if (ms <= 0) return 'expired';
  const h = Math.floor(ms / 3.6e6);
  if (h < 24) return `${Math.max(1, h)} h`;
  const days = Math.floor(h / 24);
  return `${days} day${days === 1 ? '' : 's'}`;
}

/** Full URL for an image stored as a URL or an /uploads path. */
export function imageUrl(path?: string | null) {
  if (!path) return null;
  if (/^(https?:|data:|file:|content:|blob:)/.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** "₦45,000" · "From ₦20,000" · "Quote on request" */
export function listPrice(service?: Pick<Service, 'pricing'> | null) {
  const p = service?.pricing;
  if (p?.type === 'fixed' && p.basePrice) return naira(p.basePrice)!;
  if (p?.type === 'categorized' && p.categories?.length) return `From ${naira(Math.min(...p.categories.map((c) => c.price)))}`;
  return 'Quote on request';
}
export const railPrice = (s: RailService) =>
  s.basePrice ? naira(s.basePrice)! : s.pricingType === 'categorized' ? 'Several options' : 'Get a quote';

export const PRICING_LABEL: Record<PricingType, string> = { fixed: 'Fixed price', categorized: 'Tiered', negotiate: 'Negotiable' };

export const artisanName = (a?: Partial<Person> | null) => a?.businessName || a?.contactName || a?.username || 'Artisan';
export const customerName = (c?: Partial<Person> | null) => c?.fullName || c?.username || 'Customer';
export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Compares "1.2.0" style versions: negative when a is older than b. */
export function compareVersions(a: string, b: string) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff) return diff;
  }
  return 0;
}

/** Digits WhatsApp understands: 0803 123 4567 → 2348031234567 */
export function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? `234${digits.slice(1)}` : digits;
}
