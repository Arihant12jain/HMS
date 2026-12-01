import { Outlet } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { toFriendlyError } from '../../api/client';
import { ClinicForm } from '../../components/ClinicForm';
import { FadeUp } from '../../components/motion';
import { useToast } from '../../components/Toast';
import { Container, Divider, ErrorState, SectionLabel, Skeleton } from '../../components/ui';
import { useClinicByDoctor, useCreateClinic } from '../../hooks';

/**
 * Route wrapper for the doctor portal: if the doctor has no clinic yet,
 * show the setup form instead of the page they asked for.
 */
export function ClinicGate() {
  const { userId } = useAuth();
  const clinicQ = useClinicByDoctor(userId);

  if (clinicQ.isLoading) {
    return (
      <Container className="py-12">
        <Skeleton className="mb-4 h-8 w-1/3" />
        <Skeleton className="h-64 w-full" />
      </Container>
    );
  }
  if (clinicQ.isError) {
    return <Container className="py-12"><ErrorState message={toFriendlyError(clinicQ.error)} onRetry={() => clinicQ.refetch()} /></Container>;
  }
  if (!clinicQ.data) return <ClinicSetup />;
  return <Outlet />;
}

export function ClinicSetup() {
  const toast = useToast();
  const create = useCreateClinic();

  return (
    <div className="bg-sage">
      <Container className="flex justify-center py-12">
        <FadeUp className="w-full max-w-2xl">
          <div className="card p-8">
            <SectionLabel>Welcome, doctor</SectionLabel>
            <h1 className="mt-2 text-3xl">Set up your clinic</h1>
            <Divider className="my-4" />
            <p className="mb-6 text-ink-soft">Tell patients where and when they can see you. You only need to do this once.</p>

            <ClinicForm
              submitLabel="Create clinic"
              pending={create.isPending}
              onSubmit={(body) =>
                create.mutate(body, {
                  onSuccess: () => toast.success('Your clinic is set up. Patients can now book with you.'),
                  onError: (err) => toast.error(toFriendlyError(err, 'We could not save your clinic.')),
                })
              }
            />
          </div>
        </FadeUp>
      </Container>
    </div>
  );
}
