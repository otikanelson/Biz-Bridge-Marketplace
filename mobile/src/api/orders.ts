// Service requests, bookings and dashboard summaries.
import type { Booking, CancelReason, DashboardSummary, JobLocation, ServiceRequest } from '@/types';
import { get, post } from './client';

export interface NewRequest {
  serviceId: string;
  message: string;
  selectedCategory?: string;
  preferredDate: string;
  budget?: number;
  location: JobLocation;
}
type RequestResult = { message: string; request: ServiceRequest };
type BookingResult = { message: string; booking: Booking };

export const createRequest = (payload: NewRequest) => post<RequestResult>('/service-requests', payload);
export const getMyRequests = () => get<{ requests: ServiceRequest[] }>('/service-requests/mine', { limit: 50 }).then((r) => r.requests);
export const getInbox = () => get<{ requests: ServiceRequest[] }>('/service-requests/inbox', { limit: 50 }).then((r) => r.requests);
export const getRequest = (id: string) => get<{ request: ServiceRequest }>(`/service-requests/${id}`).then((r) => r.request);
export const acceptRequest = (id: string, body: { message?: string; quotedPrice?: number; estimatedDuration?: string }) =>
  post<RequestResult & { booking: Booking }>(`/service-requests/${id}/accept`, body);
export const declineRequest = (id: string, reason: string) => post<RequestResult>(`/service-requests/${id}/decline`, { reason });
export const cancelRequest = (id: string) => post<RequestResult>(`/service-requests/${id}/cancel`);

export const getMyBookings = () => get<{ bookings: Booking[] }>('/bookings/mine', { limit: 50 }).then((r) => r.bookings);
export const getMyWork = () => get<{ bookings: Booking[] }>('/bookings/work', { limit: 50 }).then((r) => r.bookings);
export const getBooking = (id: string) => get<{ booking: Booking }>(`/bookings/${id}`).then((r) => r.booking);
export const confirmBooking = (id: string) => post<BookingResult>(`/bookings/${id}/confirm`);
export const completeBooking = (id: string) => post<BookingResult>(`/bookings/${id}/complete`);
export const cancelBooking = (id: string, reason: CancelReason, note: string) =>
  post<BookingResult>(`/bookings/${id}/cancel`, { reason, note });
export const reviewBooking = (id: string, rating: number, comment: string) =>
  post<BookingResult>(`/bookings/${id}/review`, { rating, comment });

export const getDashboardSummary = () => get<DashboardSummary>('/dashboard/summary');
