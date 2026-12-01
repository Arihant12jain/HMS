import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { LocateFixed, Stethoscope, User as UserIcon } from 'lucide-react';
import { signup } from '../api/auth';
import { statusOf, toFriendlyError } from '../api/client';
import { homeFor, useAuth } from '../auth/AuthContext';
import { Button, Container, Divider, Field, SectionLabel } from '../components/ui';
import { useToast } from '../components/Toast';
import { FadeUp } from '../components/motion';
import { useGeolocation } from '../hooks';
import type { Role } from '../types';
import { useEffect } from 'react';

const ROLES: { value: Role; label: string; icon: typeof UserIcon; text: string }[] = [
  { value: 'PATIENT', label: 'Patient', icon: UserIcon, text: 'Find doctors and book visits' },
  { value: 'DOCTOR', label: 'Doctor', icon: Stethoscope, text: 'Run a clinic and take bookings' },
];

export default function Signup() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const geo = useGeolocation();

  const [role, setRole] = useState<Role>('PATIENT');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', street: '', city: '', latitude: '', longitude: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Fill coordinates once the browser hands them over.
  useEffect(() => {
    if (geo.status === 'ready' && geo.coords) {
      setForm((f) => ({ ...f, latitude: geo.coords!.lat.toFixed(6), longitude: geo.coords!.lng.toFixed(6) }));
      toast.success('Location added.');
    } else if (geo.status === 'denied') {
      toast.error('Location permission was denied. You can type coordinates instead.');
    } else if (geo.status === 'error' || geo.status === 'unsupported') {
      toast.error('We could not read your location. You can type coordinates instead.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.status]);

  const mutation = useMutation({
    mutationFn: () =>
      signup({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role,
        address: {
          street: form.street.trim(),
          city: form.city.trim(),
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
        },
      }),
    onSuccess: (res) => {
      login(res);
      toast.success('Your account is ready.');
      navigate(homeFor(res.role), { replace: true });
    },
    onError: (err) =>
      toast.error(statusOf(err) === 400 ? 'That email is already registered. Try signing in.' : toFriendlyError(err, 'Could not create your account.')),
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.password.length < 6) e.password = 'Use at least 6 characters.';
    if (!form.city.trim()) e.city = 'Please enter your city.';
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (form.latitude === '' || Number.isNaN(lat) || lat < -90 || lat > 90) e.latitude = 'Latitude must be between −90 and 90.';
    if (form.longitude === '' || Number.isNaN(lng) || lng < -180 || lng > 180) e.longitude = 'Longitude must be between −180 and 180.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (mutation.isPending || !validate()) return;
    mutation.mutate();
  };

  return (
    <section className="bg-gradient-to-b from-ivory to-sage">
      <Container className="flex justify-center py-14">
        <FadeUp className="w-full max-w-xl">
          <div className="card p-8">
            <SectionLabel>Join us</SectionLabel>
            <h1 className="mt-2 text-3xl">Create your account</h1>
            <Divider className="my-4" />

            <form onSubmit={submit} className="space-y-5" noValidate>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-navy">I am a…</legend>
                <div className="grid grid-cols-2 gap-3" role="radiogroup">
                  {ROLES.map(({ value, label, icon: Icon, text }) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={role === value}
                      onClick={() => setRole(value)}
                      className={`rounded-lg border p-4 text-left transition-colors duration-200 ${
                        role === value ? 'border-gold bg-sand ring-1 ring-gold/40' : 'border-line-strong bg-paper hover:border-gold'
                      }`}
                    >
                      <Icon className="mb-2 h-5 w-5 text-gold-dark" strokeWidth={1.5} aria-hidden />
                      <span className="block font-serif text-lg text-navy">{label}</span>
                      <span className="text-sm text-ink-soft">{text}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <Field label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
                <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-navy">Address</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={geo.status === 'loading'}
                    onClick={geo.request}
                    icon={<LocateFixed className="h-4 w-4" strokeWidth={1.5} />}
                  >
                    Use my location
                  </Button>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Street" autoComplete="street-address" value={form.street} onChange={set('street')} />
                  <Field label="City" autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} />
                  <Field label="Latitude" inputMode="decimal" value={form.latitude} onChange={set('latitude')} error={errors.latitude} />
                  <Field label="Longitude" inputMode="decimal" value={form.longitude} onChange={set('longitude')} error={errors.longitude} />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" loading={mutation.isPending}>
                Create account
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-ink-soft">
              Already registered?{' '}
              <Link to="/login" className="font-medium text-gold-dark underline underline-offset-2">
                Sign in
              </Link>
            </p>
          </div>
        </FadeUp>
      </Container>
    </section>
  );
}
