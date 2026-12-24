// Favourites, notifications, chat and reports.
import type { AppNotification, ChatMessage, Person, ServiceWithArtisan, Thread } from '@/types';
import { del, get, post } from './client';

export interface FavouriteIds {
  serviceIds: string[];
  artisanIds: string[];
}
export type FavouriteTarget = { serviceId: string } | { artisanId: string };
export const getFavourites = () => get<{ services: ServiceWithArtisan[]; artisans: Person[] }>('/favourites');
export const getFavouriteIds = () => get<FavouriteIds>('/favourites/ids');
export const addFavourite = (t: FavouriteTarget) => post<FavouriteIds>('/favourites/add', t);
export const removeFavourite = (t: FavouriteTarget) => post<FavouriteIds>('/favourites/remove', t);

export interface NotificationPage {
  notifications: AppNotification[];
  unread: number;
  page: number;
  pages: number;
}
export const getNotifications = (page: number) => get<NotificationPage>('/notifications', { page });
export const getUnread = () => get<{ notifications: number; messages: number }>('/notifications/unread-count');
export const markNotificationsRead = (id?: string) => post('/notifications/read', id ? { id } : {});
export const registerDevice = (token: string, platform: string) => post('/notifications/devices', { token, platform });
export const unregisterDevice = (token: string) => del('/notifications/devices', { token });

export const getThreads = () => get<{ threads: Thread[] }>('/messages').then((r) => r.threads);
export const getThread = (requestId: string) => get<{ thread: Thread; messages: ChatMessage[] }>(`/messages/${requestId}`);
export const sendMessage = (requestId: string, text: string) =>
  post<{ message: ChatMessage }>(`/messages/${requestId}`, { text }).then((r) => r.message);

export type ReportTarget = 'service' | 'user' | 'conversation';
export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'misleading', label: 'Misleading or wrong information' },
  { value: 'offensive', label: 'Offensive or inappropriate' },
  { value: 'scam', label: 'Looks like a scam' },
  { value: 'impersonation', label: 'Pretending to be someone else' },
  { value: 'other', label: 'Something else' },
] as const;
export const sendReport = (body: { targetType: ReportTarget; targetId: string; reason: string; details: string }) =>
  post<{ message: string }>('/reports', body);
