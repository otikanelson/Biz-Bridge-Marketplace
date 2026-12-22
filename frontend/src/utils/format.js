// Formatting helpers shared by cards, dashboards and the request form.
import { API_BASE_URL } from '../config/api';
import { PLACEHOLDER_IMAGE } from './placeholder';

export const naira = (amount) =>
  amount === null || amount === undefined || amount === '' ? null : `₦${Number(amount).toLocaleString('en-NG')}`;

export const shortDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const dayMonth = (d) => (d ? new Date(d).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' }) : '—');

export function timeAgo(d) {
  if (!d) return '';
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export function timeLeft(d) {
  if (!d) return '';
  const ms = new Date(d).getTime() - Date.now();
  if (ms <= 0) return 'expired';
  const h = Math.floor(ms / 3.6e6);
  return h >= 24 ? `${Math.floor(h / 24)} days left` : `${h} h left`;
}

/** Absolute URL for an image stored as a full URL or an /uploads path. */
export function imageSrc(path) {
  if (!path) return PLACEHOLDER_IMAGE;
  if (/^(https?:|data:)/.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export const firstImage = (service) => imageSrc(service?.images?.[0] || service?.image);

/** "₦45,000" · "From ₦20,000" · "Quote on request" */
export function listPrice(service) {
  const p = service?.pricing || {};
  if (p.type === 'fixed' && p.basePrice) return naira(p.basePrice);
  if (p.type === 'categorized' && p.categories?.length) return `From ${naira(Math.min(...p.categories.map((c) => c.price)))}`;
  return 'Quote on request';
}

export const PRICING_LABEL = { fixed: 'Fixed price', categorized: 'Tiered', negotiate: 'Negotiable' };

export const artisanName = (a) => a?.businessName || a?.contactName || a?.username || 'Artisan';
export const customerName = (c) => c?.fullName || c?.username || 'Customer';
export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';
