// Auth API calls. Tokens are stored by AuthContext via setToken.
import client from './client';

export const fetchAuthMeta = () => client.get('/meta/auth').then((r) => r.data);
export const login = (credentials) => client.post('/auth/login', credentials).then((r) => r.data);
export const demoLogin = () => client.post('/auth/demo-login').then((r) => r.data);
export const getMe = () => client.get('/auth/me').then((r) => r.data);
export const registerCustomer = (formData) => client.post('/auth/register/customer', formData).then((r) => r.data);
export const registerArtisan = (formData) => client.post('/auth/register/artisan', formData).then((r) => r.data);
export const verifyEmail = (code) => client.post('/auth/verify-email', { code }).then((r) => r.data);
export const resendVerification = () => client.post('/auth/resend-verification').then((r) => r.data);
export const getDemoInbox = () => client.get('/demo-inbox').then((r) => r.data);
