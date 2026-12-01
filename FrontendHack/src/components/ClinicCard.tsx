import { Clock, MapPin, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HoverLift, StaggerItem } from './motion';
import { Avatar, ButtonLink } from './ui';
import { StarRating } from './StarRating';
import { formatClock } from '../lib/datetime';
import { useReviewSummaries } from '../hooks';
import type { Clinic } from '../types';

export function ClinicCard({ clinic, highlighted, onHover }: { clinic: Clinic; highlighted?: boolean; onHover?: (id: number | null) => void }) {
  const doctorId = clinic.doctor?.id;
  const city = clinic.address?.city;
  const summary = useReviewSummaries().data?.find((s) => s.doctorId === doctorId);
  return (
    <StaggerItem>
      <HoverLift
        className={`card p-5 ${highlighted ? 'border-gold ring-1 ring-gold/40' : ''}`}
        onMouseEnter={() => onHover?.(clinic.id)}
        onMouseLeave={() => onHover?.(null)}
      >
        <div className="flex items-start gap-4">
          <Avatar src={clinic.doctor?.imageUrl} name={clinic.doctor?.fullName ?? clinic.clinicName} size={48} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="truncate text-lg">
                {doctorId != null ? (
                  <Link to={`/patient/clinic/${doctorId}`} className="rounded hover:text-gold-dark">
                    {clinic.clinicName || 'Unnamed clinic'}
                  </Link>
                ) : (
                  clinic.clinicName || 'Unnamed clinic'
                )}
              </h3>
              {clinic.distance != null && (
                <span className="rounded-full border border-line bg-sand px-2.5 py-0.5 text-xs font-medium text-ink-soft">
                  {clinic.distance.toFixed(1)} km away
                </span>
              )}
            </div>
            {clinic.doctor?.fullName && <p className="text-sm text-ink-soft">Dr. {clinic.doctor.fullName.replace(/^dr\.?\s*/i, '')}</p>}
            {summary && summary.count > 0 && (
              <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
                <StarRating value={summary.average} size={14} />
                <span>{summary.average.toFixed(1)} ({summary.count})</span>
              </p>
            )}
            <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
              {clinic.speciality && (
                <li className="flex items-center gap-1.5">
                  <Stethoscope className="h-4 w-4 text-gold-dark" strokeWidth={1.5} aria-hidden /> {clinic.speciality}
                </li>
              )}
              {city && (
                <li className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-gold-dark" strokeWidth={1.5} aria-hidden /> {city}
                </li>
              )}
              {clinic.opening && clinic.closing && (
                <li className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-gold-dark" strokeWidth={1.5} aria-hidden />
                  {formatClock(clinic.opening)} – {formatClock(clinic.closing)}
                </li>
              )}
            </ul>
          </div>
          {doctorId != null && (
            <ButtonLink to={`/patient/clinic/${doctorId}`} variant="secondary" size="sm" className="hidden shrink-0 sm:inline-flex" aria-label={`View ${clinic.clinicName ?? 'clinic'} and book`}>
              View &amp; book
            </ButtonLink>
          )}
        </div>
      </HoverLift>
    </StaggerItem>
  );
}
