import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SearchX } from 'lucide-react';
import { ClinicCard } from '../../components/ClinicCard';
import { StaggerList } from '../../components/motion';
import { Container, EmptyState, ErrorState, PageHeader, SkeletonCards } from '../../components/ui';
import { toFriendlyError } from '../../api/client';
import { SPECIALITIES } from '../../lib/specialities';
import { useClinicSearch, useDebounce } from '../../hooks';

export default function SearchClinics() {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const [chip, setChip] = useState<string | null>(null);
  const debounced = useDebounce(text, 350);
  const query = useClinicSearch(debounced, chip);
  const results = query.data ?? [];

  const onText = (v: string) => {
    setText(v);
    setChip(null);
    setParams(v.trim() ? { q: v.trim() } : {}, { replace: true });
  };
  const onChip = (s: string) => {
    const next = chip === s ? null : s;
    setChip(next);
    if (next) setText('');
  };

  const searching = text !== debounced || query.isFetching;
  const term = chip ?? debounced.trim();

  return (
    <div className="bg-mist">
      <Container className="py-12">
        <PageHeader label="Find care" title="Search by symptom or speciality">
          Try “fever”, “skin”, “heart”, “tooth” or “child”. We’ll match you with the right speciality.
        </PageHeader>

        <div className="card mb-6 p-5">
          <label htmlFor="clinic-search" className="sr-only">Search clinics</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" strokeWidth={1.5} aria-hidden />
            <input
              id="clinic-search"
              type="search"
              autoComplete="off"
              value={text}
              onChange={(e) => onText(e.target.value)}
              placeholder="What brings you in?"
              className="input !pl-11 !py-3 text-base"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by speciality">
            {SPECIALITIES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={chip === s}
                onClick={() => onChip(s)}
                className={`rounded-full border px-3.5 py-1 text-sm transition-colors duration-200 ${
                  chip === s ? 'border-navy bg-navy text-ivory' : 'border-line-strong bg-paper text-navy hover:border-gold hover:bg-sand'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {query.isLoading && !query.data ? (
          <SkeletonCards count={4} />
        ) : query.isError && !query.data ? (
          <ErrorState message={toFriendlyError(query.error)} onRetry={() => query.refetch()} />
        ) : results.length === 0 ? (
          <EmptyState icon={<SearchX className="h-7 w-7" strokeWidth={1.5} />} title="No matching clinics">
            {term ? `Nothing matched “${term}”. Try another symptom or a different speciality.` : 'No clinics have been added yet.'}
          </EmptyState>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-soft" aria-live="polite">
              {results.length} {results.length === 1 ? 'clinic' : 'clinics'}
              {term ? ` for “${term}”` : ''}
              {searching ? ' · updating…' : ''}
            </p>
            <StaggerList key={term} className="space-y-4">
              {results.map((c) => (
                <ClinicCard key={c.id} clinic={c} />
              ))}
            </StaggerList>
          </>
        )}
      </Container>
    </div>
  );
}
