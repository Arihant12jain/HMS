import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { registerAuthHandlers, setAuthToken } from '../api/client';
import { decodeExp } from '../lib/jwt';
import type { AuthResponse, Role } from '../types';

interface AuthState {
  jwt: string;
  role: Role;
  userId: number;
}

interface AuthContextValue {
  jwt: string | null;
  role: Role | null;
  userId: number | null;
  isAuthenticated: boolean;
  login: (res: AuthResponse) => void;
  logout: (opts?: { redirect?: boolean; reason?: string }) => void;
  /** Set when the session ended on its own (expiry / 401), so the login page can say why. */
  sessionNotice: string | null;
  clearSessionNotice: () => void;
}

const STORAGE_KEY = 'hackoverflow.auth';
const AuthContext = createContext<AuthContextValue | null>(null);

function loadStored(): AuthState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<AuthState>;
    if (!s.jwt || !s.userId || (s.role !== 'PATIENT' && s.role !== 'DOCTOR')) return null;
    const exp = decodeExp(s.jwt);
    if (exp && exp <= Date.now()) return null;
    return { jwt: s.jwt, role: s.role, userId: Number(s.userId) };
  } catch {
    return null;
  }
}

function persist(state: AuthState | null) {
  try {
    if (state) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: keep the in-memory session only */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState | null>(() => {
    const s = loadStored();
    setAuthToken(s?.jwt ?? null); // set before any child query can fire
    return s;
  });
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const timer = useRef<number | undefined>();

  const logout = useCallback(
    (opts?: { redirect?: boolean; reason?: string }) => {
      window.clearTimeout(timer.current);
      setAuthToken(null);
      persist(null);
      setState(null);
      queryClient.clear();
      if (opts?.reason) setSessionNotice(opts.reason);
      if (opts?.redirect !== false) navigate('/login', { replace: true });
    },
    [navigate, queryClient],
  );

  const login = useCallback((res: AuthResponse) => {
    const next: AuthState = { jwt: res.jwt, role: res.role, userId: res.userId };
    setAuthToken(next.jwt);
    persist(next);
    setState(next);
    setSessionNotice(null);
  }, []);

  // Wire the axios interceptors to this context.
  useEffect(() => {
    registerAuthHandlers({
      unauthorized: () => logout({ reason: 'Your session has expired. Please sign in again.' }),
      forbidden: () => navigate('/forbidden', { replace: true }),
    });
  }, [logout, navigate]);

  // Proactively expire the session when the token's exp passes (tokens last 24h).
  useEffect(() => {
    window.clearTimeout(timer.current);
    const exp = decodeExp(state?.jwt);
    if (!exp) return;
    const ms = Math.min(exp - Date.now(), 2 ** 31 - 1);
    timer.current = window.setTimeout(
      () => logout({ reason: 'Your session has expired. Please sign in again.' }),
      Math.max(ms, 0),
    );
    return () => window.clearTimeout(timer.current);
  }, [state?.jwt, logout]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const s = loadStored();
      setAuthToken(s?.jwt ?? null);
      setState(s);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      jwt: state?.jwt ?? null,
      role: state?.role ?? null,
      userId: state?.userId ?? null,
      isAuthenticated: !!state,
      login,
      logout,
      sessionNotice,
      clearSessionNotice: () => setSessionNotice(null),
    }),
    [state, login, logout, sessionNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function homeFor(role: Role | null): string {
  return role === 'DOCTOR' ? '/doctor' : role === 'PATIENT' ? '/patient/find' : '/';
}
