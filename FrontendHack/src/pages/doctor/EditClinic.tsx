import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { statusOf, toFriendlyError } from '../../api/client';
import { ClinicForm, clinicToFormValues } from '../../components/ClinicForm';
import { FadeUp } from '../../components/motion';
import { useToast } from '../../components/Toast';
import { Container, ErrorState, PageHeader, Skeleton } from '../../components/ui';
import { useClinicByDoctor, useUpdateClinic } from '../../hooks';

export default function EditClinic() {
  const { userId } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const clinicQ = useClinicByDoctor(userId);
  const update = useUpdateClinic();
  const clinic = clinicQ.data;
  const initial = useMemo(() => (clinic ? clinicToFormValues(clinic) : undefined), [clinic]);

  if (clinicQ.isLoading) {
    return (
      <div className="bg-sage">
        <Container className="py-12">
          <Skeleton className="mb-4 h-8 w-1/3" />
          <Skeleton className="h-64 w-full" />
        </Container>
      </div>
    );
  }
  if (clinicQ.isError || !clinic || !initial) {
    return (
      <div className="bg-sage">
        <Container className="py-12">
          <ErrorState message={clinicQ.isError ? toFriendlyError(clinicQ.error) : 'We could not find your clinic.'} onRetry={() => clinicQ.refetch()} />
        </Container>
      </div>
    );
  }

  return (
    <div className="bg-sage">
      <Container className="flex justify-center py-12">
        <FadeUp className="w-full max-w-2xl">
          <div className="card p-8">
            <PageHeader label="Your clinic" title="Edit clinic details">
              Correct your hours, address or map position. Patients find you by these coordinates.
            </PageHeader>
            <ClinicForm
              initial={initial}
              submitLabel="Save changes"
              pending={update.isPending}
              showMap
              onSubmit={(body) =>
                update.mutate(body, {
                  onSuccess: () => {
                    toast.success('Your clinic details were saved.');
                    navigate('/doctor');
                  },
                  onError: (err) => {
                    console.error('Clinic update failed', statusOf(err), err);
                    toast.error(
                      statusOf(err) === 404
                        ? 'The server could not find your clinic to update. Is the backend running the latest code?'
                        : toFriendlyError(err, 'We could not save your changes.'),
                    );
                  },
                })
              }
            />
          </div>
        </FadeUp>
      </Container>
    </div>
  );
}
