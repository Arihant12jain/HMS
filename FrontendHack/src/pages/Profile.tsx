import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { CalendarCheck, CalendarClock, Clock, Mail, MapPin, Stethoscope, Timer, User as UserIcon, Navigation } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { toFriendlyError } from '../api/client';
import { FadeUp } from '../components/motion';
import { Avatar, ButtonLink, Container, Divider, ErrorState, SectionLabel, Skeleton } from '../components/ui';
import { ReviewList } from '../components/ReviewList';
import { StarRating } from '../components/StarRating';
import { formatClock } from '../lib/datetime';
import { useClinicByDoctor, useDoctorReviews, useMyAppointments, useProfile } from '../hooks';

function Row({ icon, label, value }: { icon: ReactNode; label: string; value?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-gold-dark" aria-hidden>{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs uppercase tracking-wider text-ink-muted">{label}</dt>
        <dd className="break-words text-ink">{value || '—'}</dd>
      </div>
    </div>
  );
}

const coord = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toFixed(5) : null);

export default function Profile() {
  const { role, userId } = useAuth();
  const profileQ = useProfile();
  const isDoctor = role === 'DOCTOR';
  const clinic = useClinicByDoctor(isDoctor ? userId : null).data;
  const { upcoming, past, isLoading: apptsLoading } = useMyAppointments();
  const reviewsQ = useDoctorReviews(isDoctor ? userId : null);
  const dist = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    (reviewsQ.data?.reviews ?? []).forEach((r) => {
      const i = Math.round(r.rating) - 1;
      if (i >= 0 && i < 5) counts[i] += 1;
    });
    return counts;
  }, [reviewsQ.data]);

  if (profileQ.isLoading) {
    return (
      <div className="bg-mist">
        <Container className="py-12">
          <Skeleton className="mb-6 h-10 w-1/3" />
          <Skeleton className="h-64 w-full" />
        </Container>
      </div>
    );
  }
  if (profileQ.isError || !profileQ.data) {
    return (
      <div className="bg-mist">
        <Container className="py-12">
          <ErrorState message={profileQ.isError ? toFriendlyError(profileQ.error) : 'We could not load your profile.'} onRetry={() => profileQ.refetch()} />
        </Container>
      </div>
    );
  }

  const u = profileQ.data;
  const a = u.address;
  const street = [a?.street, a?.city].filter(Boolean).join(', ');
  const lat = coord(a?.latitude);
  const lng = coord(a?.longitude);

  return (
    <div className="bg-mist">
      <Container className="py-12">
        <FadeUp>
          <header className="card mb-8 flex flex-col items-center gap-5 p-8 text-center sm:flex-row sm:text-left">
            <Avatar src={u.imageUrl} name={u.fullName} size={96} />
            <div className="min-w-0">
              <SectionLabel>{isDoctor ? 'Doctor' : 'Patient'} profile</SectionLabel>
              <h1 className="mt-1 text-3xl sm:text-4xl">{u.fullName || 'Unnamed user'}</h1>
              <p className="mt-1 break-all text-ink-soft">{u.email}</p>
            </div>
          </header>
        </FadeUp>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="card p-6" aria-labelledby="account-h">
            <SectionLabel>Account</SectionLabel>
            <h2 id="account-h" className="mt-1 text-2xl">Your details</h2>
            <Divider className="my-4" />
            <dl className="space-y-4">
              <Row icon={<UserIcon className="h-4 w-4" />} label="Full name" value={u.fullName} />
              <Row icon={<Mail className="h-4 w-4" />} label="Email" value={u.email} />
              <Row icon={<Stethoscope className="h-4 w-4" />} label="Account type" value={isDoctor ? 'Doctor' : 'Patient'} />
              <Row icon={<MapPin className="h-4 w-4" />} label="Address" value={street} />
              <Row icon={<Navigation className="h-4 w-4" />} label="Coordinates" value={lat && lng ? `${lat}, ${lng}` : null} />
            </dl>
          </section>

          {isDoctor ? (
            <section className="card p-6" aria-labelledby="clinic-h">
              <SectionLabel>Practice</SectionLabel>
              <h2 id="clinic-h" className="mt-1 text-2xl">{clinic?.clinicName || 'Your clinic'}</h2>
              <Divider className="my-4" />
              {clinic ? (
                <>
                  <dl className="space-y-4">
                    <Row icon={<Stethoscope className="h-4 w-4" />} label="Speciality" value={clinic.speciality} />
                    <Row icon={<Mail className="h-4 w-4" />} label="Clinic email" value={clinic.email} />
                    <Row icon={<Clock className="h-4 w-4" />} label="Hours" value={clinic.opening && clinic.closing ? `${formatClock(clinic.opening)} – ${formatClock(clinic.closing)}` : null} />
                    <Row icon={<Timer className="h-4 w-4" />} label="Visit length" value={`${clinic.slotLength} minutes`} />
                    <Row icon={<MapPin className="h-4 w-4" />} label="Clinic address" value={[clinic.address?.street, clinic.address?.city].filter(Boolean).join(', ')} />
                    <Row
                      icon={<Navigation className="h-4 w-4" />}
                      label="Clinic coordinates"
                      value={coord(clinic.address?.latitude) && coord(clinic.address?.longitude) ? `${coord(clinic.address?.latitude)}, ${coord(clinic.address?.longitude)}` : null}
                    />
                  </dl>
                  <ButtonLink to="/doctor/clinic" variant="secondary" className="mt-6">Edit clinic</ButtonLink>
                </>
              ) : (
                <p className="text-ink-soft">You haven’t set up a clinic yet.</p>
              )}
            </section>
          ) : (
            <section className="card p-6" aria-labelledby="visits-h">
              <SectionLabel>Visits</SectionLabel>
              <h2 id="visits-h" className="mt-1 text-2xl">Your appointments</h2>
              <Divider className="my-4" />
              <dl className="space-y-4">
                <Row icon={<CalendarClock className="h-4 w-4" />} label="Upcoming" value={apptsLoading ? '…' : String(upcoming.length)} />
                <Row icon={<CalendarCheck className="h-4 w-4" />} label="Completed" value={apptsLoading ? '…' : String(past.length)} />
              </dl>
              <ButtonLink to="/patient/appointments" variant="secondary" className="mt-6">View my appointments</ButtonLink>
            </section>
          )}
        </div>

        {isDoctor && (
          <section id="ratings" className="mt-8 scroll-mt-24" aria-labelledby="ratings-h">
            <SectionLabel>Ratings</SectionLabel>
            <h2 id="ratings-h" className="mt-1 text-2xl">Ratings and feedback</h2>
            <Divider className="my-4" />
            {reviewsQ.isError ? (
              <ErrorState message={toFriendlyError(reviewsQ.error, 'We could not load your reviews.')} onRetry={() => reviewsQ.refetch()} />
            ) : (
              <div className="grid gap-8 lg:grid-cols-3">
                <div className="card h-fit p-6">
                  {reviewsQ.isLoading ? (
                    <Skeleton className="h-32 w-full" />
                  ) : (reviewsQ.data?.count ?? 0) === 0 ? (
                    <p className="text-ink-soft">No ratings yet. Patients can rate you after a completed visit.</p>
                  ) : (
                    <>
                      <p className="font-serif text-5xl text-navy">{reviewsQ.data!.average.toFixed(1)}</p>
                      <StarRating value={reviewsQ.data!.average} size={20} className="mt-2" />
                      <p className="mt-1 text-sm text-ink-soft">
                        Based on {reviewsQ.data!.count} {reviewsQ.data!.count === 1 ? 'review' : 'reviews'}
                      </p>
                      <ul className="mt-5 space-y-2" aria-label="Rating breakdown">
                        {[5, 4, 3, 2, 1].map((n) => {
                          const c = dist[n - 1];
                          const pct = reviewsQ.data!.count ? (c / reviewsQ.data!.count) * 100 : 0;
                          return (
                            <li key={n} className="flex items-center gap-3 text-sm text-ink-soft">
                              <span className="w-12 shrink-0">{n} {n === 1 ? 'star' : 'stars'}</span>
                              <span className="h-2 flex-1 overflow-hidden rounded-full bg-sand" role="presentation">
                                <span className="block h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                              </span>
                              <span className="w-6 text-right tabular-nums">{c}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                </div>
                <div className="lg:col-span-2">
                  <ReviewList
                    reviews={reviewsQ.data?.reviews ?? []}
                    loading={reviewsQ.isLoading}
                    emptyText="Feedback from patients will appear here after their completed visits."
                  />
                </div>
              </div>
            )}
          </section>
        )}
      </Container>
    </div>
  );
}
