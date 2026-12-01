import type { ReactNode } from 'react';
import { CalendarDays, CheckCircle2, Clock, Mail } from 'lucide-react';
import { HoverLift, StaggerItem } from './motion';
import { Avatar } from './ui';
import { formatDate, formatRange } from '../lib/datetime';
import type { Appointment, User } from '../types';

/** One appointment row. `party` is whoever the viewer is meeting (the doctor, or the patient). */
export function AppointmentCard({
  appointment,
  party,
  subtitle,
  showEmail,
  actions,
}: {
  appointment: Appointment;
  party?: User | null;
  subtitle?: string | null;
  showEmail?: boolean;
  actions?: ReactNode;
}) {
  const pending = appointment.status;
  return (
    <StaggerItem>
      <HoverLift className="card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Avatar src={party?.imageUrl} name={party?.fullName} size={48} />
            <div className="min-w-0">
              <p className="truncate font-serif text-lg text-navy">{party?.fullName || 'Unknown'}</p>
              {subtitle && <p className="truncate text-sm text-ink-soft">{subtitle}</p>}
              {showEmail && party?.email && (
                <p className="flex items-center gap-1.5 truncate text-sm text-ink-soft">
                  <Mail className="h-3.5 w-3.5 text-gold-dark" strokeWidth={1.5} aria-hidden /> {party.email}
                </p>
              )}
            </div>
          </div>
          <div className="space-y-1 text-sm text-ink-soft sm:text-right">
            <p className="flex items-center gap-1.5 sm:justify-end">
              <CalendarDays className="h-4 w-4 text-gold-dark" strokeWidth={1.5} aria-hidden />
              {formatDate(appointment.startTime)}
            </p>
            <p className="flex items-center gap-1.5 sm:justify-end">
              <Clock className="h-4 w-4 text-gold-dark" strokeWidth={1.5} aria-hidden />
              {formatRange(appointment.startTime, appointment.endTime)}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:flex-col sm:items-end">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                pending ? 'border-gold/50 bg-sand text-gold-dark' : 'border-forest/30 bg-sage text-forest'
              }`}
            >
              {!pending && <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />}
              {pending ? 'Upcoming' : 'Completed'}
            </span>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>
        </div>
      </HoverLift>
    </StaggerItem>
  );
}
