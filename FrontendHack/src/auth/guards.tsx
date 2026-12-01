import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from './AuthContext';
import type { Role } from '../types';

/** Requires a signed-in user; otherwise sends them to /login and remembers where they were going. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Requires a specific role. A signed-in user with the wrong role gets the "not allowed" page. */
export function RequireRole({ role }: { role: Role }) {
  const { isAuthenticated, role: current } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (current !== role) return <Navigate to="/forbidden" replace />;
  return <Outlet />;
}

/** For /login and /signup: signed-in users are sent to their own home. */
export function RedirectIfAuthed() {
  const { isAuthenticated, role } = useAuth();
  if (isAuthenticated) return <Navigate to={homeFor(role)} replace />;
  return <Outlet />;
}
