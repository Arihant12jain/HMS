import { useMemo, useState } from 'react';
import { CalendarClock, CalendarOff } from 'lucide-react';
import { AppointmentCard } from '../../components/AppointmentCard';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StaggerList } from '../../components/motion';
import { Tabs } from '../../components/Tabs';
import { useToast } from '../../components/Toast';
import { Button, ButtonLink, Container, EmptyState, ErrorState, PageHeader, SkeletonCards } from '../../components/ui';
import { toFriendlyError } from '../../api/client';
import { formatDate, formatRange, parseLocal } from '../../lib/datetime';
import { bookingErrorMessage, useCancelAppointment, useClinics, useMyAppointments } from '../../hooks';
import type { Appointment } from '../../types';

type Tab = 'upcoming' | 'past';

export default function MyAppointments() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [toCancel, setToCancel] = useState<Appointment | null>(null);
  const { upcoming, past, isLoading, isError, error, refetch } = useMyAppointments();
  const clinics = useClinics();
  const cancel = useCancelAppointment();

  // Join doctor → clinic so each card can show the clinic name and speciality.
  const clinicByDoctor = useMemo(() => {
    const m = new Map<number, { name?: string | null; speciality?: string | null }>();
    (clinics.data ?? []).forEach((c) => c.doctor?.id != null && m.set(c.doctor.id, { name: c.clinicName, speciality: c.speciality }));
    return m;
  }, [clinics.data]);

  const list = tab === 'upcoming' ? upcoming : past;

  const doCancel = () => {
    if (!toCancel || cancel.isPending) return;
    cancel.mutate(toCancel.id, {
      onSuccess: () => {
        toast.success('Your appointment was cancelled.');
        setToCancel(null);
      },
      onError: (err) => toast.error(bookingErrorMessage(err)),
    });
  };

  return (
    <div className="bg-mist">
      <Container className="py-12">
        <PageHeader label="Your visits" title="My appointments" />
        <Tabs
          label="Appointments"
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
            { key: 'past', label: 'Past', count: past.length },
          ]}
        />

        <div className="mt-6" role="tabpanel">
          {isLoading ? (
            <SkeletonCards count={3} />
          ) : isError ? (
            <ErrorState message={toFriendlyError(error)} onRetry={() => refetch()} />
          ) : list.length === 0 ? (
            <EmptyState
              icon={tab === 'upcoming' ? <CalendarClock className="h-7 w-7" strokeWidth={1.5} /> : <CalendarOff className="h-7 w-7" strokeWidth={1.5} />}
              title={tab === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'}
              action={tab === 'upcoming' ? <ButtonLink to="/patient/find">Find a doctor</ButtonLink> : undefined}
            >
              {tab === 'upcoming' ? 'When you book a visit it will appear here.' : 'Completed visits will be listed here.'}
            </EmptyState>
          ) : (
            <StaggerList key={tab} className="space-y-4">
              {list.map((a) => {
                const info = a.doctor?.id != null ? clinicByDoctor.get(a.doctor.id) : undefined;
                return (
                  <AppointmentCard
                    key={a.id}
                    appointment={a}
                    party={a.doctor}
                    subtitle={[info?.name, info?.speciality].filter(Boolean).join(' · ') || null}
                    actions={
                      a.status ? (
                        (parseLocal(a.startTime)?.getTime() ?? 0) <= Date.now() ? undefined : <Button size="sm" variant="secondary" onClick={() => setToCancel(a)} aria-label={`Cancel appointment on ${formatDate(a.startTime)}`}>
                          Cancel
                        </Button>
                      ) : a.doctor?.id != null ? (
                        <ButtonLink
                          to={`/patient/clinic/${a.doctor.id}#reviews`}
                          size="sm"
                          variant="secondary"
                          aria-label={`Rate your visit on ${formatDate(a.startTime)}`}
                        >
                          Rate this visit
                        </ButtonLink>
                      ) : undefined
                    }
                  />
                );
              })}
            </StaggerList>
          )}
        </div>
      </Container>

      <ConfirmDialog
        open={!!toCancel}
        title="Cancel this appointment?"
        destructive
        confirmLabel="Yes, cancel it"
        loading={cancel.isPending}
        onConfirm={doCancel}
        onCancel={() => setToCancel(null)}
      >
        {toCancel && (
          <p>
            Your visit with <strong className="text-navy">{toCancel.doctor?.fullName ?? 'the doctor'}</strong> on{' '}
            {formatDate(toCancel.startTime)}, {formatRange(toCancel.startTime, toCancel.endTime)} will be removed. This can’t be undone.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
