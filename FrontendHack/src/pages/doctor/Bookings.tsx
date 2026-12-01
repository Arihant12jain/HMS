import { useState } from 'react';
import { CalendarClock, Check } from 'lucide-react';
import { AppointmentCard } from '../../components/AppointmentCard';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StaggerList } from '../../components/motion';
import { useToast } from '../../components/Toast';
import { Button, Container, EmptyState, ErrorState, PageHeader, SkeletonCards } from '../../components/ui';
import { toFriendlyError } from '../../api/client';
import { formatDate, formatRange } from '../../lib/datetime';
import { bookingErrorMessage, useCancelAppointment, useCompleteAppointment, useMyAppointments } from '../../hooks';
import type { Appointment } from '../../types';

export default function Bookings() {
  const toast = useToast();
  const { upcoming, isLoading, isError, error, refetch } = useMyAppointments();
  const complete = useCompleteAppointment();
  const cancel = useCancelAppointment();
  const [toCancel, setToCancel] = useState<Appointment | null>(null);

  // /appointments/complete/{id} TOGGLES server-side, so exactly one call may be in flight at a time.
  const markCompleted = (a: Appointment) => {
    if (complete.isPending) return;
    complete.mutate(a, {
      onSuccess: () => toast.success('Marked as completed.'),
      onError: (err) => toast.error(toFriendlyError(err, 'We could not update that appointment.')),
    });
  };

  const doCancel = () => {
    if (!toCancel || cancel.isPending) return;
    cancel.mutate(toCancel.id, {
      onSuccess: () => {
        toast.success('The appointment was cancelled.');
        setToCancel(null);
      },
      onError: (err) => toast.error(bookingErrorMessage(err)),
    });
  };

  return (
    <div className="bg-sage">
      <Container className="py-12">
        <PageHeader label="Bookings" title="Upcoming bookings">
          Mark visits completed once they’re done, or cancel one that can’t go ahead.
        </PageHeader>

        {isLoading ? (
          <SkeletonCards count={4} />
        ) : isError ? (
          <ErrorState message={toFriendlyError(error)} onRetry={() => refetch()} />
        ) : upcoming.length === 0 ? (
          <EmptyState icon={<CalendarClock className="h-7 w-7" strokeWidth={1.5} />} title="No bookings yet">
            When patients book with you, their appointments will appear here.
          </EmptyState>
        ) : (
          <StaggerList className="space-y-4">
            {upcoming.map((a) => {
              const busy = complete.isPending && complete.variables?.id === a.id;
              return (
                <AppointmentCard
                  key={a.id}
                  appointment={a}
                  party={a.patient}
                  showEmail
                  actions={
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={busy}
                        disabled={complete.isPending}
                        onClick={() => markCompleted(a)}
                        icon={!busy ? <Check className="h-4 w-4" strokeWidth={1.5} /> : undefined}
                        aria-label={`Mark appointment with ${a.patient?.fullName ?? 'patient'} as completed`}
                      >
                        Mark completed
                      </Button>
                      <Button size="sm" variant="secondary" disabled={complete.isPending} onClick={() => setToCancel(a)} aria-label={`Cancel appointment with ${a.patient?.fullName ?? 'patient'}`}>
                        Cancel
                      </Button>
                    </>
                  }
                />
              );
            })}
          </StaggerList>
        )}
      </Container>

      <ConfirmDialog
        open={!!toCancel}
        title="Cancel this booking?"
        destructive
        confirmLabel="Yes, cancel it"
        loading={cancel.isPending}
        onConfirm={doCancel}
        onCancel={() => setToCancel(null)}
      >
        {toCancel && (
          <p>
            The visit with <strong className="text-navy">{toCancel.patient?.fullName ?? 'the patient'}</strong> on{' '}
            {formatDate(toCancel.startTime)}, {formatRange(toCancel.startTime, toCancel.endTime)} will be removed. This can’t be undone.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
