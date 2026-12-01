import { lazy, Suspense, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, MapPin, Search, ShieldCheck } from 'lucide-react';
import { FadeUp, HoverLift, StaggerItem, StaggerList } from '../components/motion';
import { Button, ButtonLink, Container, Divider, SectionLabel } from '../components/ui';
import { homeFor, useAuth } from '../auth/AuthContext';
import { SPECIALITIES } from '../lib/specialities';

const ArmillarySphere = lazy(() => import('../components/three/ArmillarySphere'));

const STEPS = [
  { icon: Search, title: 'Search', text: 'Describe a symptom or choose a speciality. “Fever”, “skin” and “tooth” all work.' },
  { icon: MapPin, title: 'Find', text: 'See doctors near you, sorted by distance, on a list and on the map.' },
  { icon: CalendarCheck, title: 'Book', text: 'Pick a free slot that suits you and confirm in a single step.' },
];

export default function Landing() {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();
  const [query, setQuery] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    const target = `/patient/search${q ? `?q=${encodeURIComponent(q)}` : ''}`;
    navigate(isAuthenticated && role === 'PATIENT' ? target : '/login', { state: { from: target } });
  };

  return (
    <>
      {/* Hero: a soft ivory → sage fill */}
      <section className="overflow-hidden bg-gradient-to-b from-ivory via-sage to-sage">
        <Container className="grid items-center gap-8 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div>
          <FadeUp delay={0.04}>
            <h1 className="max-w-2xl text-4xl leading-[1.12] sm:text-5xl lg:text-6xl">
              Find the right doctor and book a time that suits you.
            </h1>
          </FadeUp>
          <FadeUp delay={0.14}>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
              Search by symptom or speciality, see who is nearby, and choose a free slot.
            </p>
          </FadeUp>
          <FadeUp delay={0.24}>
            <form onSubmit={submit} className="mt-9 flex max-w-xl flex-col gap-3 sm:flex-row" role="search">
              <label htmlFor="hero-search" className="sr-only">Search by symptom or speciality</label>
              <input
                id="hero-search"
                className="input flex-1 !py-3.5 text-base shadow-card"
                placeholder="e.g. fever, skin rash, heart, tooth…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <Button type="submit" size="lg" icon={<Search className="h-4 w-4" strokeWidth={1.5} />}>
                Find a doctor
              </Button>
            </form>
          </FadeUp>
          <FadeUp delay={0.32}>
            <div className="mt-8 flex max-w-xl flex-wrap gap-2">
              {SPECIALITIES.slice(0, 6).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setQuery(s)}
                  className="rounded-full border border-line-strong bg-paper/80 px-3.5 py-1 text-sm text-navy transition-colors hover:border-gold hover:bg-sand"
                >
                  {s}
                </button>
              ))}
            </div>
          </FadeUp>
          </div>

          {/* The one 3D moment on the page. Loaded on demand; the hero reads fine without it. */}
          <Suspense fallback={<div className="h-72 sm:h-96 lg:h-[30rem]" aria-hidden />}>
            <ArmillarySphere className="h-72 w-full sm:h-96 lg:h-[30rem]" />
          </Suspense>
        </Container>
      </section>

      {/* How it works: powder-blue fill */}
      <section className="bg-mist">
        <Container className="py-16">
          <div className="text-center">
            <SectionLabel>How it works</SectionLabel>
            <h2 className="mt-2 text-3xl">Three simple steps</h2>
            <Divider className="mx-auto mt-4" />
          </div>
          <StaggerList className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <StaggerItem key={title}>
                <HoverLift className="card h-full p-6 text-center">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-sand text-gold-dark">
                    <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden />
                  </div>
                  <p className="section-label">Step {i + 1}</p>
                  <h3 className="mt-1 text-xl">{title}</h3>
                  <p className="mt-2 text-ink-soft">{text}</p>
                </HoverLift>
              </StaggerItem>
            ))}
          </StaggerList>
        </Container>
      </section>

      {/* Call to action: warm sand fill */}
      <section className="bg-sand">
        <Container className="py-16">
          <div className="card mx-auto flex max-w-3xl flex-col items-center gap-4 p-8 text-center sm:p-10">
            <ShieldCheck className="h-8 w-8 text-forest" strokeWidth={1.5} aria-hidden />
            <h2 className="text-2xl sm:text-3xl">Are you a doctor?</h2>
            <p className="max-w-lg text-ink-soft">
              Set up your clinic in minutes, publish your hours, and let patients book directly into your calendar.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              {isAuthenticated ? (
                <ButtonLink to={homeFor(role)}>Go to my dashboard</ButtonLink>
              ) : (
                <>
                  <ButtonLink to="/signup" variant="primary">Create an account</ButtonLink>
                  <ButtonLink to="/login" variant="secondary">Sign in</ButtonLink>
                </>
              )}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
