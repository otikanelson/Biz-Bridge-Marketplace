// Service requests, bookings and dashboard summaries.
import client from './client';

const data = (p) => p.then((r) => r.data);

// Requests
export const createRequest = (payload) => data(client.post('/service-requests', payload));
export const getMyRequests = (params) => data(client.get('/service-requests/mine', { params }));
export const getInbox = (params) => data(client.get('/service-requests/inbox', { params }));
export const acceptRequest = (id, payload) => data(client.post(`/service-requests/${id}/accept`, payload));
export const declineRequest = (id, reason) => data(client.post(`/service-requests/${id}/decline`, { reason }));
export const cancelRequest = (id) => data(client.post(`/service-requests/${id}/cancel`));

// Bookings
export const getMyBookings = (params) => data(client.get('/bookings/mine', { params }));
export const getMyWork = (params) => data(client.get('/bookings/work', { params }));
export const getBooking = (id) => data(client.get(`/bookings/${id}`));
export const confirmBooking = (id) => data(client.post(`/bookings/${id}/confirm`));
export const completeBooking = (id) => data(client.post(`/bookings/${id}/complete`));
export const cancelBooking = (id, reason, note) => data(client.post(`/bookings/${id}/cancel`, { reason, note }));
export const reviewBooking = (id, rating, comment) => data(client.post(`/bookings/${id}/review`, { rating, comment }));

// Dashboard
export const getDashboardSummary = () => data(client.get('/dashboard/summary'));
export const getMyServices = () => data(client.get('/services/my-services'));
export const toggleServiceActive = (id, isActive) => data(client.put(`/services/${id}`, { isActive }));
export const getSavedAddresses = () => data(client.get('/users/me/addresses'));
