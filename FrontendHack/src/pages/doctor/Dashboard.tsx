import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CalendarClock, CheckCircle2, CalendarDays } from 'lucide-react';
import { AppointmentCard } from '../../components/AppointmentCard';
import { CountUp, HoverLift, StaggerItem, StaggerList } from '../../components/motion';
import { StarRating } from '../../components/StarRating';
import { Container, EmptyState, ErrorState, PageHeader, Skeleton, SkeletonCards, SectionLabel, ButtonLink } from '../../components/ui';
import { toFriendlyError } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { isSameLocalDay, parseLocal } from '../../lib/datetime';
import { useClinicByDoctor, useDoctorReviews, useMyAppointments } from '../../hooks';

export default function Dashboard() {
  const { userId } = useAuth();
  const clinic = useClinicByDoctor(userId).data;
  const reviews = useDoctorReviews(userId).data;
  const { upcoming, past, isLoading, isError, error, refetch } = useMyAppointments();

  const { today, later } = useMemo(() => {
    const now = new Date();
    const t = upcoming.filter((a) => {
      const d = parseLocal(a.startTime);
      return d ? isSameLocalDay(d, now) : false;
    });
    const l = upcoming.filter((a) => !t.includes(a));
    return { today: t, later: l };
  }, [upcoming]);

  const stats = [
    { label: 'Today', value: today.length, icon: CalendarDays },
    { label: 'Upcoming', value: upcoming.length, icon: CalendarClock },
    { label: 'Completed', value: past.length, icon: CheckCircle2 },
  ];

  return (
    <div className="bg-mist">
      <Container className="py-12">
        <PageHeader label="Dashboard" title={clinic?.clinicName ? `Welcome to ${clinic.clinicName}` : 'Your practice at a glance'}>
          Today’s bookings and what’s coming up next.
        </PageHeader>
        {reviews && reviews.count > 0 && (
          <Link
            to="/profile"
            className="-mt-4 mb-8 inline-flex items-center gap-2 rounded text-sm text-ink-soft hover:text-navy"
            aria-label={`Your rating: ${reviews.average.toFixed(1)} out of 5 from ${reviews.count} reviews. View ratings and feedback`}
          >
            <StarRating value={reviews.average} size={15} />
            <span>{reviews.average.toFixed(1)} ({reviews.count} {reviews.count === 1 ? 'review' : 'reviews'})</span>
          </Link>
        )}

        <StaggerList className="grid gap-4 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon }) => (
            <StaggerItem key={label}>
              <HoverLift className="card flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-sand text-gold-dark">
                  <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden />
                </div>
                <div>
                  <p className="section-label">{label}</p>
                  {isLoading ? <Skeleton className="mt-1 h-8 w-12" /> : <CountUp value={value} className="font-serif text-4xl text-navy" />}
                </div>
              </HoverLift>
            </StaggerItem>
          ))}
        </StaggerList>

        <div className="mt-12 space-y-10">
          {isLoading ? (
            <SkeletonCards count={3} />
          ) : isError ? (
            <ErrorState message={toFriendlyError(error)} onRetry={() => refetch()} />
          ) : (
            <>
              <section aria-labelledby="today-h">
                <SectionLabel>Today</SectionLabel>
                <h2 id="today-h" className="mb-4 mt-1 text-2xl">Today’s bookings</h2>
                {today.length === 0 ? (
                  <EmptyState icon={<CalendarCheck className="h-7 w-7" strokeWidth={1.5} />} title="A quiet day">
                    No appointments are scheduled for today.
                  </EmptyState>
                ) : (
                  <StaggerList className="space-y-4">
                    {today.map((a) => <AppointmentCard key={a.id} appointment={a} party={a.patient} showEmail />)}
                  </StaggerList>
                )}
              </section>

              <section aria-labelledby="later-h">
                <SectionLabel>Coming up</SectionLabel>
                <h2 id="later-h" className="mb-4 mt-1 text-2xl">Upcoming bookings</h2>
                {later.length === 0 ? (
                  <p className="text-ink-soft">Nothing else on the calendar yet.</p>
                ) : (
                  <>
                    <StaggerList className="space-y-4">
                      {later.slice(0, 5).map((a) => <AppointmentCard key={a.id} appointment={a} party={a.patient} showEmail />)}
                    </StaggerList>
                    {later.length > 5 && (
                      <div className="mt-5"><ButtonLink to="/doctor/bookings" variant="secondary">See all {later.length} bookings</ButtonLink></div>
                    )}
                  </>
                )}
              </section>
            </>
          )}
        </div>
      </Container>
    </div>
  );
}
