import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarX, Clock, Mail, MapPin, ShieldCheck, Stethoscope, Timer } from 'lucide-react';
import { AnimatedCheck, StaggerList } from '../../components/motion';
import { Modal } from '../../components/Modal';
import { ReviewForm } from '../../components/ReviewForm';
import { ReviewList } from '../../components/ReviewList';
import { SlotChip } from '../../components/SlotChip';
import { StarRating } from '../../components/StarRating';
import { useToast } from '../../components/Toast';
import { Avatar, Button, ButtonLink, Container, Divider, EmptyState, ErrorState, Skeleton, SectionLabel } from '../../components/ui';
import { errorCodeOf, statusOf, toFriendlyError } from '../../api/client';
import { formatClock, formatLongDate, formatRange, isoDate, parseLocal } from '../../lib/datetime';
import { bookingErrorMessage, useBookAppointment, useClinicByDoctor, useDoctorReviews, useReviewEligibility, useSlots, useSubmitReview } from '../../hooks';
import type { Slot } from '../../types';

const GoldBurst = lazy(() => import('../../components/three/GoldBurst'));

export default function ClinicDetail() {
  const { doctorId: raw } = useParams();
  const doctorId = Number(raw);
  const toast = useToast();
  const clinicQ = useClinicByDoctor(Number.isFinite(doctorId) ? doctorId : null);
  const clinic = clinicQ.data ?? null;

  const today = useMemo(() => isoDate(new Date()), []);
  const maxDate = useMemo(() => isoDate(new Date(Date.now() + 60 * 86_400_000)), []);
  const [date, setDate] = useState(today);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [booked, setBooked] = useState<Slot | null>(null);

  const slotsQ = useSlots(clinic?.doctor?.id ?? null, date);
  const book = useBookAppointment();

  const validDoctor = Number.isFinite(doctorId) ? doctorId : null;
  const reviewsQ = useDoctorReviews(validDoctor);
  const eligibilityQ = useReviewEligibility(validDoctor);
  const submitReview = useSubmitReview();
  const { hash } = useLocation();
  const reviewsReady = !!clinic;

  // Arriving with #reviews (e.g. from "Rate this visit") scrolls to the section once it has rendered.
  useEffect(() => {
    if (hash !== '#reviews' || !reviewsReady) return;
    const el = document.getElementById('reviews');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [hash, reviewsReady]);

  const sendReview = ({ rating, comment }: { rating: number; comment: string }) => {
    if (validDoctor == null || submitReview.isPending) return;
    submitReview.mutate(
      { doctorId: validDoctor, rating, ...(comment ? { comment } : {}) },
      {
        onSuccess: ({ created }) => toast.success(created ? 'Thank you for your feedback.' : 'Your review was updated.'),
        onError: (err) =>
          toast.error(
            statusOf(err) === 409
              ? 'You can leave a review after a completed visit with this doctor.'
              : toFriendlyError(err, 'We could not save your review.'),
          ),
      },
    );
  };

  // Hide slots that have already started when looking at today.
  const slots = useMemo(() => {
    const now = Date.now();
    return (slotsQ.data ?? []).filter((s) => (parseLocal(s.startTime)?.getTime() ?? 0) > now);
  }, [slotsQ.data]);

  // A selection is only valid while that slot is still on offer.
  useEffect(() => {
    if (selected && !slots.some((s) => s.id === selected.id)) setSelected(null);
  }, [slots, selected]);

  const confirm = () => {
    if (!selected || book.isPending) return;
    const slot = selected;
    book.mutate(slot, {
      onSuccess: () => {
        setBooked(slot);
        setSelected(null);
      },
      onError: (err) => {
        toast.error(bookingErrorMessage(err));
        setSelected(null);
        const code = errorCodeOf(err);
        if (code === 'SLOT_TAKEN' || code === 'SLOT_NOT_FOUND') slotsQ.refetch();
      },
    });
  };

  if (clinicQ.isLoading) {
    return (
      <Container className="py-12">
        <Skeleton className="mb-6 h-8 w-1/3" />
        <Skeleton className="h-48 w-full" />
      </Container>
    );
  }
  if (clinicQ.isError) {
    return <Container className="py-12"><ErrorState message={toFriendlyError(clinicQ.error)} onRetry={() => clinicQ.refetch()} /></Container>;
  }
  if (!clinic) {
    return (
      <Container className="py-12">
        <EmptyState icon={<Stethoscope className="h-7 w-7" strokeWidth={1.5} />} title="Clinic not found" action={<ButtonLink to="/patient/search">Search clinics</ButtonLink>}>
          This doctor has not set up a clinic yet.
        </EmptyState>
      </Container>
    );
  }

  const addr = [clinic.address?.street, clinic.address?.city].filter(Boolean).join(', ');

  return (
    <div className="bg-sand">
      <Container className="py-12">
        <Link to="/patient/search" className="mb-6 inline-flex items-center gap-1.5 rounded text-sm text-ink-soft hover:text-navy">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden /> Back to search
        </Link>

        <div className="grid gap-8 lg:grid-cols-5">
          {/* Clinic information */}
          <section className="card h-fit p-6 lg:col-span-2" aria-labelledby="clinic-name">
            <div className="flex items-center gap-4">
              <Avatar src={clinic.doctor?.imageUrl} name={clinic.doctor?.fullName ?? clinic.clinicName} size={64} />
              <div className="min-w-0">
                <SectionLabel>{clinic.speciality || 'Clinic'}</SectionLabel>
                <h1 id="clinic-name" className="mt-1 text-2xl">{clinic.clinicName || 'Unnamed clinic'}</h1>
                {clinic.doctor?.fullName && <p className="text-ink-soft">Dr. {clinic.doctor.fullName.replace(/^dr\.?\s*/i, '')}</p>}
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3 rounded-md border border-line bg-sand px-4 py-3" aria-label="Doctor rating">
              <ShieldCheck className="h-5 w-5 shrink-0 text-gold-dark" strokeWidth={1.5} aria-hidden />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-navy">
                  {clinic.doctor?.fullName ? `Dr. ${clinic.doctor.fullName.replace(/^dr.?s*/i, '')}` : 'Your doctor'}
                  {clinic.speciality ? <span className="font-normal text-ink-soft"> · {clinic.speciality}</span> : null}
                </p>
                {reviewsQ.isLoading ? (
                  <Skeleton className="mt-1 h-4 w-32" />
                ) : (reviewsQ.data?.count ?? 0) > 0 ? (
                  <p className="mt-0.5 flex items-center gap-2 text-sm text-ink-soft">
                    <StarRating value={reviewsQ.data!.average} size={15} />
                    <span>{reviewsQ.data!.average.toFixed(1)} ({reviewsQ.data!.count} {reviewsQ.data!.count === 1 ? 'review' : 'reviews'})</span>
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-ink-muted">No reviews yet</p>
                )}
              </div>
            </div>
            <Divider className="my-5" />
            <dl className="space-y-3 text-[0.95rem]">
              <Row icon={<Stethoscope className="h-4 w-4" />} label="Speciality" value={clinic.speciality} />
              <Row icon={<Mail className="h-4 w-4" />} label="Email" value={clinic.email} />
              <Row icon={<Clock className="h-4 w-4" />} label="Hours" value={clinic.opening && clinic.closing ? `${formatClock(clinic.opening)} – ${formatClock(clinic.closing)}` : null} />
              <Row icon={<Timer className="h-4 w-4" />} label="Visit length" value={`${clinic.slotLength} minutes`} />
              <Row icon={<MapPin className="h-4 w-4" />} label="Address" value={addr} />
            </dl>
          </section>

          {/* Date + slots */}
          <section className="card p-6 lg:col-span-3" aria-labelledby="book-heading">
            <SectionLabel>Book a visit</SectionLabel>
            <h2 id="book-heading" className="mt-1 text-2xl">Choose a date and time</h2>
            <Divider className="my-5" />

            <label htmlFor="visit-date" className="mb-1.5 block text-sm font-medium text-navy">Date</label>
            <input
              id="visit-date"
              type="date"
              min={today}
              max={maxDate}
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="input max-w-[14rem]"
            />
            <p className="mt-2 text-sm text-ink-soft">{formatLongDate(date)}</p>

            <div className="mt-6" aria-live="polite">
              {slotsQ.isLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" role="status" aria-label="Loading slots">
                  {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-10 !rounded-full" />)}
                </div>
              ) : slotsQ.isError ? (
                <ErrorState message={toFriendlyError(slotsQ.error, 'We could not load the available times.')} onRetry={() => slotsQ.refetch()} />
              ) : slots.length === 0 ? (
                <div className="flex flex-col items-center rounded-lg border border-dashed border-line-strong py-10 text-center">
                  <CalendarX className="mb-2 h-6 w-6 text-gold-dark" strokeWidth={1.5} aria-hidden />
                  <p className="font-serif text-lg text-navy">No free slots on this day</p>
                  <p className="text-sm text-ink-soft">Please try another date.</p>
                </div>
              ) : (
                <StaggerList
                  key={date}
                  className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
                  role="radiogroup"
                  aria-label={`Available times on ${formatLongDate(date)}`}
                >
                  {slots.map((s) => (
                    <SlotChip key={s.id} slot={s} selected={selected?.id === s.id} onSelect={() => setSelected(s)} />
                  ))}
                </StaggerList>
              )}
            </div>

            <div className="mt-8 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink-soft" aria-live="polite">
                {selected ? <>Selected: <strong className="text-navy">{formatRange(selected.startTime, selected.endTime)}</strong></> : 'Select a time to continue.'}
              </p>
              <Button size="lg" disabled={!selected} loading={book.isPending} onClick={confirm}>
                Confirm booking
              </Button>
            </div>
          </section>
        </div>

        {/* Reviews */}
        <section id="reviews" className="mt-12 scroll-mt-24" aria-labelledby="reviews-h">
          <SectionLabel>Reviews</SectionLabel>
          <h2 id="reviews-h" className="mt-1 text-2xl">What patients say</h2>
          <Divider className="my-5" />
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="lg:col-span-3">
              {reviewsQ.isError ? (
                <ErrorState message={toFriendlyError(reviewsQ.error, 'We could not load the reviews.')} onRetry={() => reviewsQ.refetch()} />
              ) : (
                <ReviewList
                  reviews={reviewsQ.data?.reviews ?? []}
                  loading={reviewsQ.isLoading}
                  emptyText="Be the first to share your experience once you have visited this doctor."
                />
              )}
            </div>
            <div className="lg:col-span-2">
              {eligibilityQ.data?.canReview ? (
                <ReviewForm
                  key={eligibilityQ.data.review?.id ?? 'new'}
                  review={eligibilityQ.data.review}
                  loading={submitReview.isPending}
                  onSubmit={sendReview}
                />
              ) : eligibilityQ.isError ? (
                <ErrorState
                  message={toFriendlyError(eligibilityQ.error, 'We could not check whether you can review this doctor.')}
                  onRetry={() => eligibilityQ.refetch()}
                />
              ) : eligibilityQ.isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : eligibilityQ.data?.reason === 'NO_COMPLETED_APPOINTMENT' ? (
                <p className="rounded-lg border border-line bg-paper p-5 text-ink-soft">
                  You can leave a review after a completed visit with this doctor.
                </p>
              ) : null}
            </div>
          </div>
        </section>
      </Container>

      <Modal open={!!booked} onClose={() => setBooked(null)} title="Appointment booked" hideClose>
        <div className="flex flex-col items-center py-2 text-center">
          <div className="relative flex h-24 w-24 items-center justify-center">
            {/* One burst of gold dust, in answer to the booking just confirmed. */}
            <Suspense fallback={null}>
              <GoldBurst className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2" />
            </Suspense>
            <AnimatedCheck />
          </div>
          <p className="mt-4 text-ink-soft">
            You’re booked with <strong className="text-navy">{clinic.clinicName}</strong>
            {booked && <> on {formatLongDate(booked.startTime)}, {formatRange(booked.startTime, booked.endTime)}.</>}
          </p>
          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="secondary" onClick={() => setBooked(null)}>Book another</Button>
            <ButtonLink to="/patient/appointments">View my appointments</ButtonLink>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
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
