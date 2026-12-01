import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Cross, LogOut, Menu, X } from 'lucide-react';
import { homeFor, useAuth } from '../auth/AuthContext';
import { useProfile } from '../hooks';
import { Avatar, Button, ButtonLink } from './ui';
import { EASE } from './motion';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const PATIENT_LINKS: NavItem[] = [
  { to: '/patient/find', label: 'Nearby' },
  { to: '/patient/search', label: 'Search' },
  { to: '/patient/appointments', label: 'My appointments' },
];
const DOCTOR_LINKS: NavItem[] = [
  { to: '/doctor', label: 'Dashboard', end: true },
  { to: '/doctor/bookings', label: 'Bookings' },
  { to: '/doctor/past', label: 'Past' },
  { to: '/doctor/clinic', label: 'Clinic' },
];

export function Navbar() {
  const { isAuthenticated, role, logout } = useAuth();
  const { data: profile } = useProfile();
  const [open, setOpen] = useState(false);
  const links: NavItem[] = role === 'DOCTOR' ? DOCTOR_LINKS : role === 'PATIENT' ? PATIENT_LINKS : [];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded px-1 py-1 text-[0.95rem] font-medium transition-colors duration-200 ${
      isActive ? 'text-gold-light' : 'text-ivory/85 hover:text-ivory'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-gold/30 bg-navy text-ivory shadow-card">
      <nav className="mx-auto flex h-16 max-w-content items-center justify-between px-4 sm:px-6" aria-label="Main">
        <Link to={isAuthenticated ? homeFor(role) : '/'} className="flex items-center gap-2.5 rounded">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-gold/60 text-gold-light">
            <Cross className="h-4 w-4" strokeWidth={2} aria-hidden />
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-ivory">Hack-Overflow</span>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <Link to="/profile" aria-label="View my profile" className="flex items-center gap-2.5 rounded-md px-1.5 py-1 transition-colors hover:bg-navy-light">
                <Avatar src={profile?.imageUrl} name={profile?.fullName} size={34} />
                <span className="max-w-[10rem] truncate text-sm text-ivory/90">{profile?.fullName ?? (role === 'DOCTOR' ? 'Doctor' : 'Patient')}</span>
              </Link>
              <Button variant="ghost" size="sm" className="!text-ivory hover:!bg-navy-light" icon={<LogOut className="h-4 w-4" strokeWidth={1.5} />} onClick={() => logout()}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost" size="sm" className="!text-ivory hover:!bg-navy-light">
                Sign in
              </ButtonLink>
              <ButtonLink to="/signup" variant="gold" size="sm">
                Create account
              </ButtonLink>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded p-2 text-ivory md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-6 w-6" strokeWidth={1.5} /> : <Menu className="h-6 w-6" strokeWidth={1.5} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: { duration: 0.25, ease: EASE } }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.18, ease: EASE } }}
            className="overflow-hidden border-t border-gold/20 md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-3" onClick={() => setOpen(false)}>
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={(s) => `${linkClass(s)} py-2`}>
                  {l.label}
                </NavLink>
              ))}
              {isAuthenticated ? (
                <>
                  <Link to="/profile" className="py-2 text-ivory/85">My profile</Link>
                  <button type="button" className="py-2 text-left text-ivory/85" onClick={() => logout()}>
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="py-2 text-ivory/85">Sign in</Link>
                  <Link to="/signup" className="py-2 text-gold-light">Create account</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
