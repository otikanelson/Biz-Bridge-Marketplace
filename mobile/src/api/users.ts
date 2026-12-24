import type { LocalImage, Person, Profile, ReviewPage, SavedAddress, Service } from '@/types';
import { appendImage, del, get, post, put } from './client';

export const getProfile = (id: string) =>
  get<{ user: Profile; services: Service[]; isOwnProfile: boolean }>(`/users/${id}`);
export const getMyProfile = () => get<{ user: Profile; services: Service[] }>('/users/me/profile').then((r) => r.user);
export const updateMyProfile = (fields: Record<string, unknown>) => put<{ user: Profile }>('/users/me/profile', fields);
export const uploadProfileImage = (image: LocalImage) => {
  const form = new FormData();
  appendImage(form, 'profileImage', image);
  return post<{ profileImage: string }>('/users/me/profile/image', form);
};
export const getArtisanReviews = (id: string, page = 1, limit = 10) => get<ReviewPage>(`/users/${id}/reviews`, { page, limit });
export const getFeaturedArtisans = () => get<{ artisans: Person[] }>('/users/featured', { limit: 10 }).then((r) => r.artisans);

type Addresses = { addresses: SavedAddress[] };
export type AddressInput = Omit<SavedAddress, '_id'>;
export const getAddresses = () => get<Addresses>('/users/me/addresses').then((r) => r.addresses);
export const addAddress = (a: AddressInput) => post<Addresses>('/users/me/addresses', a);
export const updateAddress = (id: string, a: AddressInput) => put<Addresses>(`/users/me/addresses/${id}`, a);
export const deleteAddress = (id: string) => del<Addresses>(`/users/me/addresses/${id}`);

export const deleteAccount = (password: string) => del<{ message: string }>('/users/me', { password });
export const getBlocked = () => get<{ users: Person[] }>('/users/me/blocked').then((r) => r.users);
export const blockUser = (id: string) => post<{ message: string }>(`/users/${id}/block`);
export const unblockUser = (id: string) => del<{ message: string }>(`/users/${id}/block`);
