import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { LocateFixed, MapPinOff, SearchX } from 'lucide-react';
import { ClinicCard } from '../../components/ClinicCard';
import { ClinicMap } from '../../components/ClinicMap';
import { StaggerList } from '../../components/motion';
import { Button, Container, EmptyState, ErrorState, PageHeader, SkeletonCards } from '../../components/ui';
import { toFriendlyError } from '../../api/client';
import { distanceKm } from '../../lib/geo';
import { useClinics, useDebounce, useGeolocation, useNearestClinics } from '../../hooks';
import type { Clinic } from '../../types';

const fmtCoord = (n: number) => n.toFixed(4);

export default function FindDoctors() {
  const geo = useGeolocation();
  const [radius, setRadius] = useState(10);
  const debouncedRadius = useDebounce(radius, 300);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [manualError, setManualError] = useState('');
  const query = useNearestClinics(geo.coords, debouncedRadius);
  const clinics = query.data ?? [];

  // Used to explain an empty result: every clinic with its distance from the current position.
  const allClinics = useClinics();
  const totalClinics = allClinics.data?.length ?? null;
  const ranked = useMemo<Clinic[]>(() => {
    if (!geo.coords) return [];
    return (allClinics.data ?? [])
      .filter((c) => Number.isFinite(c.address?.latitude) && Number.isFinite(c.address?.longitude))
      .map((c) => ({ ...c, distance: distanceKm(geo.coords!.lat, geo.coords!.lng, c.address!.latitude!, c.address!.longitude!) }))
      .sort((a, b) => a.distance! - b.distance!);
  }, [allClinics.data, geo.coords]);
  const closest = ranked[0] ?? null;

  // Ask once on arrival; browsers show their own permission prompt.
  useEffect(() => {
    geo.request();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blocked = geo.status === 'denied' || geo.status === 'unsupported' || geo.status === 'error';

  const applyManual = (e: FormEvent) => {
    e.preventDefault();
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (manualLat.trim() === '' || manualLng.trim() === '' || Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setManualError('Enter a latitude between −90 and 90 and a longitude between −180 and 180.');
      return;
    }
    setManualError('');
    geo.setManual(lat, lng);
  };

  // When nothing is in range, show every clinic on the map so the gap is visible.
  const mapClinics = clinics.length > 0 ? clinics : ranked;
  const accuracyKm = geo.accuracy != null ? geo.accuracy / 1000 : null;

  return (
    <div className="bg-sage">
      <Container className="py-12">
        <PageHeader label="Nearby care" title="Doctors near you">
          Drag the slider to widen or narrow your search. Results are sorted by distance.
        </PageHeader>

        <div className="card mb-8 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex-1">
              <label htmlFor="radius" className="mb-2 flex items-center justify-between text-sm font-medium text-navy">
                <span>Search radius</span>
                <span className="rounded-full border border-line bg-sand px-2.5 py-0.5 text-xs">{radius} km</span>
              </label>
              <input
                id="radius"
                type="range"
                min={1}
                max={50}
                step={1}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                aria-valuetext={`${radius} kilometres`}
                className="w-full accent-[#B08D57]"
              />
              <div className="mt-1 flex justify-between text-xs text-ink-muted" aria-hidden>
                <span>1 km</span>
                <span>50 km</span>
              </div>
            </div>
            <Button variant="secondary" loading={geo.status === 'loading'} onClick={geo.request} icon={<LocateFixed className="h-4 w-4" strokeWidth={1.5} />}>
              {geo.coords && !geo.manual ? 'Update my location' : 'Use my location'}
            </Button>
          </div>

          {geo.coords && (
            <div className="mt-4 border-t border-line pt-4 text-sm text-ink-soft">
              <p aria-live="polite">
                {geo.manual ? 'Using the location you chose' : 'Detected location'}:{' '}
                <strong className="text-navy">{fmtCoord(geo.coords.lat)}, {fmtCoord(geo.coords.lng)}</strong>
                {accuracyKm != null && (
                  <>
                    {' '}
                    (accurate to about {accuracyKm >= 1 ? `${accuracyKm.toFixed(accuracyKm >= 10 ? 0 : 1)} km` : `${Math.round(geo.accuracy!)} m`})
                  </>
                )}
              </p>
              {accuracyKm != null && accuracyKm >= 5 && (
                <p className="mt-1 text-burgundy">
                  Your browser is only guessing your position (often from your internet connection). Click the map, or enter coordinates below, to set it exactly.
                </p>
              )}
              <details className="mt-2">
                <summary className="cursor-pointer rounded text-gold-dark underline-offset-2 hover:underline">Wrong location? Set it yourself</summary>
                <form onSubmit={applyManual} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
                  <div>
                    <label htmlFor="m-lat" className="mb-1 block text-xs font-medium text-navy">Latitude</label>
                    <input id="m-lat" className="input" inputMode="decimal" value={manualLat} onChange={(e) => setManualLat(e.target.value)} placeholder="e.g. 28.6139" />
                  </div>
                  <div>
                    <label htmlFor="m-lng" className="mb-1 block text-xs font-medium text-navy">Longitude</label>
                    <input id="m-lng" className="input" inputMode="decimal" value={manualLng} onChange={(e) => setManualLng(e.target.value)} placeholder="e.g. 77.2090" />
                  </div>
                  <Button type="submit" size="md">Use these coordinates</Button>
                </form>
                {manualError && <p role="alert" className="mt-2 text-burgundy">{manualError}</p>}
                <p className="mt-2 text-xs text-ink-muted">You can also click anywhere on the map to place yourself there.</p>
              </details>
            </div>
          )}
        </div>

        {blocked && !geo.coords ? (
          <EmptyState
            icon={<MapPinOff className="h-7 w-7" strokeWidth={1.5} />}
            title="We need your location"
            action={<Button onClick={geo.request}>Try again</Button>}
          >
            {geo.status === 'denied'
              ? 'Location access was blocked. Allow it in your browser’s site settings, or use the search page instead.'
              : 'We could not determine where you are. You can still search by symptom or speciality.'}
          </EmptyState>
        ) : !geo.coords || (query.isLoading && !query.data) ? (
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="lg:col-span-3"><SkeletonCards count={3} /></div>
            <div className="skeleton hidden h-[420px] lg:col-span-2 lg:block" />
          </div>
        ) : query.isError && !query.data ? (
          <ErrorState message={toFriendlyError(query.error)} onRetry={() => query.refetch()} />
        ) : (
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <p className="mb-4 text-sm text-ink-soft" aria-live="polite">
                {clinics.length} {clinics.length === 1 ? 'clinic' : 'clinics'} within {debouncedRadius} km
              </p>
              {clinics.length === 0 ? (
                <EmptyState icon={<SearchX className="h-7 w-7" strokeWidth={1.5} />} title="No clinics in this range">
                  {totalClinics === 0
                    ? 'No clinics have been registered yet. A doctor needs to create one first.'
                    : closest
                      ? `The closest of ${totalClinics} ${totalClinics === 1 ? 'clinic' : 'clinics'} is “${closest.clinicName ?? 'Unnamed clinic'}”, ${closest.distance!.toFixed(1)} km away. It is saved at ${fmtCoord(closest.address!.latitude!)}, ${fmtCoord(closest.address!.longitude!)}. If that isn’t where the clinic really is, the clinic’s saved coordinates are wrong. If that’s right, your location above may be wrong.`
                      : `There ${totalClinics === 1 ? 'is 1 clinic' : `are ${totalClinics} clinics`}, but none has a saved address, so none can be placed near you.`}
                </EmptyState>
              ) : (
                <StaggerList key={`${debouncedRadius}-${clinics.length}`} className="space-y-4">
                  {clinics.map((c) => (
                    <ClinicCard key={c.id} clinic={c} highlighted={activeId === c.id} onHover={setActiveId} />
                  ))}
                </StaggerList>
              )}
            </div>
            <div className="lg:col-span-2">
              <div className="lg:sticky lg:top-24">
                <ClinicMap center={geo.coords} clinics={mapClinics} activeId={activeId} onSelect={setActiveId} onPick={(p) => geo.setManual(p.lat, p.lng)} />
                <p className="mt-2 text-xs text-ink-muted">The green dot is you. Click the map to move it.</p>
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
