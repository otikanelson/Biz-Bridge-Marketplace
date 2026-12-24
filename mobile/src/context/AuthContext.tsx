// The logged-in user and every auth action the screens need (the website's context/AuthContext.jsx).
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import * as authApi from '@/api/auth';
import { ApiError, getToken, setApiHandlers, setToken } from '@/api/client';
import { paths } from '@/lib/nav';
import { disablePush, enablePush, isPushOn } from '@/lib/push';
import { clearCache } from '@/lib/queryClient';
import { readJson, tokenStore, writeJson } from '@/lib/storage';
import type { LocalImage, SessionUser } from '@/types';

const USER_KEY = 'bizzbridge.user';

type Result = { success: true; user: SessionUser } | { success: false; message: string; code?: string };

interface Auth {
  user: SessionUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  isArtisan: boolean;
  isDemo: boolean;
  /** Logged in, but has to confirm their email before sending or accepting requests. */
  needsVerification: boolean;
  displayName: string;
  meta: authApi.AuthMeta;
  login: (email: string, password: string) => Promise<Result>;
  demoLogin: () => Promise<Result>;
  register: (role: 'customer' | 'artisan', fields: Record<string, string>, photo: LocalImage | null) => Promise<Result>;
  /** For password changes and resets, which return a new session. */
  startSession: (session: authApi.Session) => Promise<void>;
  updateUser: (user: SessionUser) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);
const DEFAULT_META: authApi.AuthMeta = { mailProvider: 'demo', demoLoginEnabled: false, emailVerification: 'required', passwordResetEnabled: false };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { data: meta = DEFAULT_META } = useQuery({ queryKey: ['auth-meta'], queryFn: authApi.fetchAuthMeta, staleTime: 5 * 60 * 1000 });

  const updateUser = useCallback((next: SessionUser) => {
    setUser(next);
    writeJson(USER_KEY, next);
  }, []);

  const startSession = useCallback(
    async ({ token, user: next }: authApi.Session) => {
      setToken(token);
      await tokenStore.set(token);
      updateUser(next);
    },
    [updateUser],
  );

  const endSession = useCallback(async () => {
    setToken(null);
    setUser(null);
    await Promise.all([tokenStore.clear(), writeJson(USER_KEY, null), clearCache()]);
  }, []);

  const logout = useCallback(async () => {
    await disablePush(); // needs the token, so before ending the session
    await endSession();
  }, [endSession]);

  const refreshUser = useCallback(async () => {
    if (!getToken()) return;
    const { user: next } = await authApi.getMe();
    updateUser(next);
  }, [updateUser]);

  useEffect(() => {
    setApiHandlers({
      onSessionExpired: () => void endSession(),
      onVerifyEmail: () => router.push(paths.verifyEmail()),
    });
  }, [endSession]);

  // On start: show the saved user straight away, then renew the session in the background.
  useEffect(() => {
    (async () => {
      const [token, saved] = await Promise.all([tokenStore.get().catch(() => null), readJson<SessionUser>(USER_KEY)]);
      if (token) {
        setToken(token);
        if (saved) {
          setUser(saved);
          setLoading(false);
        }
        try {
          await startSession(await authApi.refresh());
          if (await isPushOn()) await enablePush(false);
        } catch (err) {
          // An older backend has no /auth/refresh. Offline is fine too: keep the saved session.
          if (err instanceof ApiError && err.status === 404) await refreshUser().catch(() => {});
        }
      }
      setLoading(false);
    })();
  }, [startSession, refreshUser]);

  const run = useCallback(
    async (request: () => Promise<authApi.Session>): Promise<Result> => {
      try {
        const session = await request();
        await clearCache(); // nothing from a previous account
        await startSession(session);
        return { success: true, user: session.user };
      } catch (err) {
        const e = err as ApiError;
        return { success: false, message: e.message, code: e.code };
      }
    },
    [startSession],
  );

  const value = useMemo<Auth>(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      isArtisan: user?.role === 'artisan',
      isDemo: !!user?.isDemo,
      needsVerification: !!user && !user.isEmailVerified && meta.emailVerification !== 'off',
      displayName: user?.fullName || user?.businessName || user?.contactName || user?.username || 'there',
      meta,
      login: (email, password) => run(() => authApi.login(email, password)),
      demoLogin: () => run(authApi.demoLogin),
      register: (role, fields, photo) => run(() => authApi.register(role, fields, photo)),
      startSession,
      updateUser,
      refreshUser,
      logout,
    }),
    [user, loading, meta, run, startSession, updateUser, refreshUser, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
