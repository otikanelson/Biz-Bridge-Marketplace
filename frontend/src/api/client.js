// One axios instance for the whole app: adds the token, unwraps errors into readable
// messages, and lets the UI react to "log in again" and "verify your email" responses.
import axios from "axios";
import { API_URL } from "../config/api";

const TOKEN_KEY = "token";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  // Older modules (api/services.js, api/userProfile.js) use the global axios instance.
  if (token) axios.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete axios.defaults.headers.common.Authorization;
}
setToken(getToken());

const client = axios.create({ baseURL: API_URL, timeout: 20000 });

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (error) => {
    const res = error.response;
    const data = res?.data || {};
    const err = new Error(
      data.message ||
        (res ?
          `Request failed (${res.status})`
        : "Could not reach the server. Check your connection and try again."),
    );
    err.status = res?.status || 0;
    err.code = data.code;
    err.data = data;

    // App-wide reactions (see AuthContext)
    if (err.code === "EMAIL_NOT_VERIFIED")
      window.dispatchEvent(new CustomEvent("bizzbridge:verify-email"));
    if (err.status === 401 && getToken())
      window.dispatchEvent(new CustomEvent("bizzbridge:session-expired"));
    return Promise.reject(err);
  },
);

export default client;
