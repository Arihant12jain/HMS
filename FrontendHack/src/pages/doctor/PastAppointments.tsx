import { useMemo, useState } from 'react';
import { History, Search, X } from 'lucide-react';
import { AppointmentCard } from '../../components/AppointmentCard';
import { StaggerList } from '../../components/motion';
import { Button, Container, EmptyState, ErrorState, PageHeader, SkeletonCards } from '../../components/ui';
import { toFriendlyError } from '../../api/client';
import { isoDate, parseLocal } from '../../lib/datetime';
import { useDebounce, useMyAppointments } from '../../hooks';

export default function PastAppointments() {
  const { past, isLoading, isError, error, refetch } = useMyAppointments();
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const debouncedName = useDebounce(name, 250);

  const filtered = useMemo(() => {
    const q = debouncedName.trim().toLowerCase();
    return past.filter((a) => {
      const d = parseLocal(a.startTime);
      if (date && (!d || isoDate(d) !== date)) return false;
      if (q && !(a.patient?.fullName ?? '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [past, date, debouncedName]);

  const filtering = !!date || !!name.trim();

  return (
    <div className="bg-mist">
      <Container className="py-12">
        <PageHeader label="Records" title="Past appointments">
          Completed visits, newest first. Filter by date or search by patient name.
        </PageHeader>

        <div className="card mb-6 grid gap-4 p-5 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <div>
            <label htmlFor="past-name" className="mb-1.5 block text-sm font-medium text-navy">Patient name</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" strokeWidth={1.5} aria-hidden />
              <input id="past-name" type="search" className="input !pl-10" placeholder="Search by name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            </div>
          </div>
          <div>
            <label htmlFor="past-date" className="mb-1.5 block text-sm font-medium text-navy">Date</label>
            <input id="past-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <Button variant="ghost" disabled={!filtering} onClick={() => { setDate(''); setName(''); }} icon={<X className="h-4 w-4" strokeWidth={1.5} />}>
            Clear
          </Button>
        </div>

        {isLoading ? (
          <SkeletonCards count={4} />
        ) : isError ? (
          <ErrorState message={toFriendlyError(error)} onRetry={() => refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={<History className="h-7 w-7" strokeWidth={1.5} />} title={filtering ? 'No matching appointments' : 'No past appointments'}>
            {filtering ? 'Try a different name or date.' : 'Completed visits will be listed here.'}
          </EmptyState>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-soft" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'appointment' : 'appointments'}</p>
            <StaggerList key={`${date}|${debouncedName}`} className="space-y-4">
              {filtered.map((a) => <AppointmentCard key={a.id} appointment={a} party={a.patient} showEmail />)}
            </StaggerList>
          </>
        )}
      </Container>
    </div>
  );
}
