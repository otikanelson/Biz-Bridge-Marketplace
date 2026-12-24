// One axios instance for the whole app, like the website's api/client.js: adds the token and
// turns every failure into an ApiError with a message that can be shown as is.
import axios, { AxiosError } from 'axios';

import { API_URL } from '@/lib/config';
import type { LocalImage } from '@/types';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly data: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
  /** No answer at all: offline, or the server is asleep. */
  get isNetwork() {
    return this.status === 0;
  }
}

let token: string | null = null;
export const getToken = () => token;
export const setToken = (next: string | null) => {
  token = next;
};

// AuthContext listens to these.
type Handlers = { onSessionExpired?: () => void; onVerifyEmail?: () => void };
const handlers: Handlers = {};
export const setApiHandlers = (next: Handlers) => Object.assign(handlers, next);

// The XHR adapter is what lets React Native upload { uri, name, type } files.
// eslint-disable-next-line import/no-named-as-default-member
const client = axios.create({ baseURL: API_URL, timeout: 20000, adapter: 'xhr' });

client.interceptors.request.use((config) => {
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (config.data instanceof FormData) {
    config.headers['Content-Type'] = 'multipart/form-data';
    config.timeout = 60000; // photos on a slow connection
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ message?: string; code?: string }>) => {
    const res = error.response;
    const err = new ApiError(
      res?.data?.message ||
        (res ? `Request failed (${res.status})` : 'Could not reach the server. Check your connection and try again.'),
      res?.status ?? 0,
      res?.data?.code,
      (res?.data as Record<string, unknown>) ?? {},
    );
    if (err.code === 'EMAIL_NOT_VERIFIED') handlers.onVerifyEmail?.();
    if (err.status === 401 && token && error.config?.headers?.Authorization) handlers.onSessionExpired?.();
    return Promise.reject(err);
  },
);

export const get = <T>(url: string, params?: object) => client.get<T>(url, { params }).then((r) => r.data);
export const post = <T>(url: string, body?: unknown) => client.post<T>(url, body).then((r) => r.data);
export const put = <T>(url: string, body?: unknown) => client.put<T>(url, body).then((r) => r.data);
export const del = <T>(url: string, body?: unknown) => client.delete<T>(url, { data: body }).then((r) => r.data);

/** Adds a picked photo to a form, on phones and on the web. */
export function appendImage(form: FormData, field: string, image: LocalImage) {
  if (image.file) form.append(field, image.file, image.name);
  else form.append(field, { uri: image.uri, name: image.name, type: image.type } as unknown as Blob);
}

export default client;
