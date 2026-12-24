// Addresses of every screen. Paths match the website, so its links open the same page in the app.
import { router, type Href } from 'expo-router';

import type { AppNotification } from '@/types';
import type { Order } from './orders';

const h = (path: string, params?: Record<string, string | undefined>) => {
  const query = Object.entries(params ?? {}).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&');
  return (query ? `${path}?${query}` : path) as Href;
};

export const paths = {
  home: h('/'),
  services: (p?: { search?: string; category?: string; location?: string }) => h('/services', p),
  service: (id: string) => h(`/services/${id}`),
  serviceReviews: (id: string) => h(`/services/${id}/reviews`),
  requestService: (id: string) => h(`/services/${id}/request`),
  profile: (id: string) => h(`/profile/${id}`),
  artisanReviews: (id: string) => h(`/profile/${id}/reviews`),
  account: h('/profile'),
  editProfile: h('/profile/edit'),
  dashboard: (p?: { tab?: string; filter?: string }) => h('/dashboard', p),
  request: (id: string) => h(`/orders/request/${id}`),
  booking: (id: string) => h(`/orders/booking/${id}`),
  messages: h('/messages'),
  thread: (requestId: string) => h(`/messages/${requestId}`),
  notifications: h('/notifications'),
  saved: h('/saved'),
  addresses: h('/addresses'),
  addService: h('/ServicesAdd'),
  editService: (id: string) => h(`/ServicesAdd/${id}`),
  advert: (id: string) => h(`/advert/${id}`),
  manageServices: h('/ServicesManagement'),
  login: (from?: string) => h('/login', { from }),
  signup: (p?: { type?: string; from?: string }) => h('/signup', p),
  verifyEmail: (from?: string) => h('/verify-email', { from }),
  forgotPassword: h('/forgot-password'),
  settings: h('/settings'),
  changePassword: h('/settings/change-password'),
  blocked: h('/settings/blocked'),
  deleteAccount: h('/settings/delete-account'),
  report: (type: string, id: string) => h('/report', { type, id }),
  about: h('/about'),
};

export const openOrder = (o: Pick<Order, 'kind' | 'id'>) => router.push(o.kind === 'booking' ? paths.booking(o.id) : paths.request(o.id));

/** Where tapping a notification goes. Works for the in-app list and for push messages. */
export function notificationHref(n: { type?: string; data?: AppNotification['data'] }): Href {
  const { bookingId, requestId } = n.data ?? {};
  if (n.type === 'message_new' && requestId) return paths.thread(requestId);
  if (bookingId) return paths.booking(bookingId);
  if (requestId) return paths.request(requestId);
  return paths.notifications;
}

/** After logging in or verifying: go back to where the person was heading. Only paths inside the app. */
export function goAfterAuth(from?: string) {
  if (from && from.startsWith('/') && !from.startsWith('//')) router.dismissTo(from as Href);
  else router.dismissTo(paths.dashboard());
}

export const goBack = () => (router.canGoBack() ? router.back() : router.replace(paths.home));
