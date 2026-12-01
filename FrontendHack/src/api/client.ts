import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { decodeExp } from '../lib/jwt';
import type { User } from '../types';

// The backend URL comes from VITE_API_BASE_URL (set as an env var on the build server).
// Vite inlines it at BUILD time. The localhost fallback exists for `npm run dev` only;
// a production build without the variable must fail loudly, not call the visitor's own machine.
const envBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
if (!envBase && import.meta.env.PROD) {
  throw new Error('VITE_API_BASE_URL is not set. Define it in the build environment and rebuild.');
}
const baseURL = (envBase || 'http://localhost:8184').replace(/\/+$/, '');

export const api = axios.create({
  baseURL,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

// ---------------------------------------------------------------------------
// Token + auth-event bridge. AuthContext owns the state; the interceptors only
// read the token and emit events, which avoids a circular import.
// ---------------------------------------------------------------------------
let currentToken: string | null = null;
let onUnauthorized: (() => void) | null = null;
let onForbidden: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  currentToken = token;
}

export function registerAuthHandlers(handlers: { unauthorized: () => void; forbidden: () => void }) {
  onUnauthorized = handlers.unauthorized;
  onForbidden = handlers.forbidden;
}

const AUTH_PATHS = ['/auth/signin', '/auth/signup'];
const isAuthCall = (url?: string) => AUTH_PATHS.some((p) => url?.includes(p));

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (currentToken && !isAuthCall(config.url)) {
    const exp = decodeExp(currentToken);
    if (exp && exp <= Date.now()) {
      onUnauthorized?.();
      return Promise.reject(new AxiosError('Session expired', 'ERR_SESSION_EXPIRED', config));
    }
    config.headers.set('Authorization', `Bearer ${currentToken}`);
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url;
    if (status === 401 && !isAuthCall(url)) onUnauthorized?.();
    if (status === 403) onForbidden?.();
    return Promise.reject(error);
  },
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function statusOf(err: unknown): number | undefined {
  return axios.isAxiosError(err) ? err.response?.status : undefined;
}

/** The machine-readable `code` from a `{ code, message }` error body, if the server sent one. */
export function errorCodeOf(err: unknown): string | undefined {
  if (!axios.isAxiosError(err)) return undefined;
  const body = err.response?.data as { code?: unknown } | string | null | undefined;
  return body && typeof body === 'object' && typeof body.code === 'string' ? body.code : undefined;
}

/** The backend usually sends 400/500 with an empty body, so map status codes to plain sentences. */
export function toFriendlyError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    if (err.code === 'ERR_SESSION_EXPIRED') return 'Your session has expired. Please sign in again.';
    if (err.code === 'ECONNABORTED') return 'The server took too long to respond.';
    if (!err.response) return 'Unable to reach the server. Is the backend running?';
    const body = err.response.data as { message?: string } | string | null | undefined;
    const serverMsg = typeof body === 'object' && body?.message ? body.message : null;
    switch (err.response.status) {
      case 400:
        return serverMsg ?? 'The request could not be processed. Please check your details.';
      case 401:
        return 'Your session has expired. Please sign in again.';
      case 403:
        return 'You are not allowed to do that.';
      case 404:
        return 'We could not find what you were looking for.';
      case 409:
        return serverMsg ?? 'That conflicts with an existing record.';
      default:
        if (err.response.status >= 500) return 'The server ran into a problem. Please try again shortly.';
    }
  }
  return fallback;
}

/** Remove the password hash that the backend leaks on nested User objects. */
export function sanitizeUser<T extends Partial<User> | null | undefined>(u: T): T {
  if (!u || typeof u !== 'object') return u;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _pw, ...rest } = u as T & { password?: unknown };
  return rest as T;
}

/** Coerce a possibly empty / non-array body into an array. */
export function asArray<T>(data: unknown): T[] {
  return Array.isArray(data) ? (data as T[]) : [];
}
