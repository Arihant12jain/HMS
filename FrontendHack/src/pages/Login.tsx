import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { LogIn } from 'lucide-react';
import { signin } from '../api/auth';
import { statusOf, toFriendlyError } from '../api/client';
import { homeFor, useAuth } from '../auth/AuthContext';
import { Button, Container, Divider, Field, SectionLabel } from '../components/ui';
import { useToast } from '../components/Toast';
import { FadeUp } from '../components/motion';

export default function Login() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const from = (location.state as { from?: string } | null)?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const mutation = useMutation({
    mutationFn: () => signin({ email: email.trim(), password }),
    onSuccess: (res) => {
      clearSessionNotice();
      login(res);
      toast.success('Welcome back.');
      navigate(from && from.startsWith(res.role === 'DOCTOR' ? '/doctor' : '/patient') ? from : homeFor(res.role), { replace: true });
    },
    onError: (err) =>
      toast.error(statusOf(err) === 401 ? 'Incorrect email or password.' : toFriendlyError(err, 'Could not sign you in.')),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || mutation.isPending) return;
    mutation.mutate();
  };

  return (
    <section className="bg-gradient-to-b from-ivory to-mist">
      <Container className="flex min-h-[calc(100vh-8rem)] items-center justify-center py-14">
        <FadeUp className="w-full max-w-md">
          <div className="card p-8">
            <SectionLabel>Welcome back</SectionLabel>
            <h1 className="mt-2 text-3xl">Sign in</h1>
            <Divider className="my-4" />
            {sessionNotice && (
              <p role="status" className="mb-4 rounded-md border border-gold/40 bg-sand px-3 py-2 text-sm text-ink-soft">
                {sessionNotice}
              </p>
            )}
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit" className="w-full" loading={mutation.isPending} icon={<LogIn className="h-4 w-4" strokeWidth={1.5} />}>
                Sign in
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-ink-soft">
              New here?{' '}
              <Link to="/signup" className="font-medium text-gold-dark underline underline-offset-2">
                Create an account
              </Link>
            </p>
          </div>
        </FadeUp>
      </Container>
    </section>
  );
}
