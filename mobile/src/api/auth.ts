import type { LocalImage, SessionUser } from '@/types';
import { appendImage, get, post } from './client';

export interface AuthMeta {
  mailProvider: string;
  demoLoginEnabled: boolean;
  emailVerification: 'required' | 'off';
  passwordResetEnabled?: boolean;
}
export interface Session {
  token: string;
  user: SessionUser;
  verificationSent?: boolean;
}
export interface AppConfig {
  minVersion: string;
  latestVersion: string;
  maintenance: boolean;
  storeUrl: { android: string | null; ios: string | null };
}
export interface DemoMail {
  _id: string;
  to: string;
  subject: string;
  text: string;
  createdAt: string;
}

export const fetchAuthMeta = () => get<AuthMeta>('/meta/auth');
export const fetchAppConfig = () => get<AppConfig>('/meta/app');
export const login = (email: string, password: string) => post<Session>('/auth/login', { email, password });
export const demoLogin = () => post<Session>('/auth/demo-login');
export const getMe = () => get<{ user: SessionUser }>('/auth/me');
export const refresh = () => post<Session>('/auth/refresh');

export function register(role: 'customer' | 'artisan', fields: Record<string, string>, photo: LocalImage | null) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => v && form.append(k, v));
  if (photo) appendImage(form, 'profileImage', photo);
  return post<Session>(`/auth/register/${role}`, form);
}

export const verifyEmail = (code: string) => post<{ user: SessionUser }>('/auth/verify-email', { code });
export const resendVerification = () => post<{ retryAfterSeconds?: number }>('/auth/resend-verification');
export const getDemoInbox = () => get<{ messages: DemoMail[] }>('/demo-inbox');

export const forgotPassword = (email: string) => post<{ message: string }>('/auth/forgot-password', { email });
export const resetPassword = (email: string, code: string, password: string) =>
  post<Session>('/auth/reset-password', { email, code, password });
export const changePassword = (currentPassword: string, newPassword: string) =>
  post<Session & { message: string }>('/auth/change-password', { currentPassword, newPassword });
