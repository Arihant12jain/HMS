import { Compass, ShieldAlert } from 'lucide-react';
import { homeFor, useAuth } from '../auth/AuthContext';
import { ButtonLink, Container } from '../components/ui';
import { FadeUp } from '../components/motion';

function Centered({ icon, label, title, text }: { icon: React.ReactNode; label: string; title: string; text: string }) {
  const { isAuthenticated, role } = useAuth();
  return (
    <section className="bg-mist">
      <Container className="flex min-h-[calc(100vh-8rem)] items-center justify-center py-14">
        <FadeUp className="w-full max-w-lg">
          <div className="card flex flex-col items-center p-10 text-center">
            <div className="mb-4 rounded-full border border-gold/50 bg-sand p-4 text-gold-dark">{icon}</div>
            <p className="section-label">{label}</p>
            <h1 className="mt-2 text-3xl">{title}</h1>
            <p className="mt-3 text-ink-soft">{text}</p>
            <ButtonLink to={isAuthenticated ? homeFor(role) : '/'} className="mt-6">
              {isAuthenticated ? 'Back to my home' : 'Back to the start'}
            </ButtonLink>
          </div>
        </FadeUp>
      </Container>
    </section>
  );
}

export function Forbidden() {
  return (
    <Centered
      icon={<ShieldAlert className="h-7 w-7" strokeWidth={1.5} />}
      label="Error 403"
      title="You’re not allowed here"
      text="This page belongs to a different kind of account. If you think this is a mistake, please sign in with the right account."
    />
  );
}

export function NotFound() {
  return (
    <Centered
      icon={<Compass className="h-7 w-7" strokeWidth={1.5} />}
      label="Error 404"
      title="We couldn’t find that page"
      text="The address may have changed, or the page may no longer exist."
    />
  );
}
