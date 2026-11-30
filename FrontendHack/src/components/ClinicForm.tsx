import { useEffect, useState, type FormEvent } from 'react';
import { LocateFixed } from 'lucide-react';
import { useToast } from './Toast';
import { ClinicMap } from './ClinicMap';
import { Button, Field } from './ui';
import { SPECIALITIES } from '../lib/specialities';
import { useGeolocation } from '../hooks';
import type { Clinic, CreateClinicRequest } from '../types';

export interface ClinicFormValues {
  clinicName: string;
  email: string;
  speciality: string;
  opening: string;
  closing: string;
  slotLength: string;
  street: string;
  city: string;
  latitude: string;
  longitude: string;
}

export const EMPTY_CLINIC_FORM: ClinicFormValues = {
  clinicName: '',
  email: '',
  speciality: SPECIALITIES[SPECIALITIES.length - 1] as string,
  opening: '09:00',
  closing: '17:00',
  slotLength: '30',
  street: '',
  city: '',
  latitude: '',
  longitude: '',
};

/** Convert a saved clinic into form strings (the backend may send "HH:mm:ss"). */
export function clinicToFormValues(c: Clinic): ClinicFormValues {
  return {
    clinicName: c.clinicName ?? '',
    email: c.email ?? '',
    speciality: c.speciality ?? EMPTY_CLINIC_FORM.speciality,
    opening: (c.opening ?? '').slice(0, 5),
    closing: (c.closing ?? '').slice(0, 5),
    slotLength: String(c.slotLength || 30),
    street: c.address?.street ?? '',
    city: c.address?.city ?? '',
    latitude: c.address?.latitude != null ? String(c.address.latitude) : '',
    longitude: c.address?.longitude != null ? String(c.address.longitude) : '',
  };
}

interface Props {
  initial?: ClinicFormValues;
  submitLabel: string;
  pending: boolean;
  onSubmit: (body: CreateClinicRequest) => void;
  /** Show saved coordinates and a click-to-set map (used when editing). */
  showMap?: boolean;
}

export function ClinicForm({ initial = EMPTY_CLINIC_FORM, submitLabel, pending, onSubmit, showMap = false }: Props) {
  const toast = useToast();
  const geo = useGeolocation();
  const [form, setForm] = useState<ClinicFormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof ClinicFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (geo.status === 'ready' && geo.coords) {
      setForm((f) => ({ ...f, latitude: geo.coords!.lat.toFixed(6), longitude: geo.coords!.lng.toFixed(6) }));
      toast.success('Location added.');
    } else if (geo.status === 'denied' || geo.status === 'error' || geo.status === 'unsupported') {
      toast.error('We could not read your location. You can type coordinates instead.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.status]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.clinicName.trim()) e.clinicName = 'Please name your clinic.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (!form.opening) e.opening = 'Required.';
    if (!form.closing) e.closing = 'Required.';
    if (form.opening && form.closing && form.closing <= form.opening) e.closing = 'Closing time must be after opening.';
    const len = Number(form.slotLength);
    if (!Number.isInteger(len) || len < 5 || len > 240) e.slotLength = 'Use a whole number between 5 and 240.';
    if (!form.city.trim()) e.city = 'Please enter the city.';
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (form.latitude === '' || Number.isNaN(lat) || lat < -90 || lat > 90) e.latitude = 'Between −90 and 90.';
    if (form.longitude === '' || Number.isNaN(lng) || lng < -180 || lng > 180) e.longitude = 'Between −180 and 180.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (pending || !validate()) return;
    onSubmit({
      clinicName: form.clinicName.trim(),
      email: form.email.trim(),
      speciality: form.speciality,
      opening: form.opening,
      closing: form.closing,
      slotLength: Number(form.slotLength),
      address: { street: form.street.trim(), city: form.city.trim(), latitude: Number(form.latitude), longitude: Number(form.longitude) },
    });
  };

  const lat = Number(form.latitude);
  const lng = Number(form.longitude);
  const hasPoint = form.latitude !== '' && form.longitude !== '' && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const known: readonly string[] = SPECIALITIES;
  const specialities = known.includes(form.speciality) ? known : [...known, form.speciality];

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Field label="Clinic name" value={form.clinicName} onChange={set('clinicName')} error={errors.clinicName} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Clinic email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
        <div>
          <label htmlFor="speciality" className="mb-1.5 block text-sm font-medium text-navy">Speciality</label>
          <select id="speciality" className="input" value={form.speciality} onChange={set('speciality')}>
            {specialities.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Opens" type="time" value={form.opening} onChange={set('opening')} error={errors.opening} />
        <Field label="Closes" type="time" value={form.closing} onChange={set('closing')} error={errors.closing} />
        <Field label="Visit length (min)" type="number" min={5} max={240} value={form.slotLength} onChange={set('slotLength')} error={errors.slotLength} />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-navy">Clinic address</p>
          <Button size="sm" variant="secondary" loading={geo.status === 'loading'} onClick={geo.request} icon={<LocateFixed className="h-4 w-4" strokeWidth={1.5} />}>
            Use my location
          </Button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Street" value={form.street} onChange={set('street')} />
          <Field label="City" value={form.city} onChange={set('city')} error={errors.city} />
          <Field label="Latitude" inputMode="decimal" value={form.latitude} onChange={set('latitude')} error={errors.latitude} />
          <Field label="Longitude" inputMode="decimal" value={form.longitude} onChange={set('longitude')} error={errors.longitude} />
        </div>

        {showMap && (
          <div className="mt-4">
            <p className="mb-2 text-sm text-ink-soft" aria-live="polite">
              {hasPoint
                ? `Pin is at ${lat.toFixed(6)}, ${lng.toFixed(6)}. Click the map to move it.`
                : 'No valid coordinates yet. Click the map to place your clinic.'}
            </p>
            <ClinicMap
              center={hasPoint ? { lat, lng } : null}
              clinics={[]}
              height={280}
              onPick={(p) => setForm((f) => ({ ...f, latitude: p.lat.toFixed(6), longitude: p.lng.toFixed(6) }))}
            />
          </div>
        )}
      </div>

      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
