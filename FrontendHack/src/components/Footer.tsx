import { Cross } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-gold/40 bg-navy text-ivory/80">
      <div className="mx-auto grid max-w-content gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-gold/60 text-gold-light">
              <Cross className="h-4 w-4" strokeWidth={2} aria-hidden />
            </span>
            <span className="font-serif text-xl text-ivory">Hack-Overflow</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed">
            Thoughtful, unhurried care, booked in a few quiet clicks.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">Explore</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/patient/find" className="hover:text-ivory">Doctors near you</Link></li>
            <li><Link to="/patient/search" className="hover:text-ivory">Search by symptom</Link></li>
            <li><Link to="/signup" className="hover:text-ivory">Join as a doctor</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">Please note</p>
          <p className="mt-3 text-sm leading-relaxed">
            This service books appointments only. In an emergency, call your local emergency number.
          </p>
        </div>
      </div>
      <div className="border-t border-ivory/10 py-4 text-center text-xs text-ivory/60">
        © {new Date().getFullYear()} Hack-Overflow. Map data © OpenStreetMap contributors.
      </div>
    </footer>
  );
}
