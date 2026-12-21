import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Logo } from '../components/Shell.jsx';
import { Button, Field, Input, Loading, Notice } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useTitle } from '../lib/hooks.js';
import { supabase } from '../lib/supabase.js';

const link = 'font-semibold text-granite underline underline-offset-2 hover:text-shadow';

function Frame({ title, intro, children, footer }) {
  useTitle(title);
  return (
    <div className="grid min-h-dvh lg:grid-cols-[5fr_6fr]">
      <div className="hidden flex-col justify-between bg-granite p-12 text-white lg:flex">
        <Logo light />
        <div>
          <p className="max-w-md text-4xl leading-tight font-bold tracking-tight">A resume for every job, built only from what is true.</p>
          <p className="mt-4 max-w-md text-white/90">Keep one master resume. ResumeIQ rewrites it for each job description, checks every line against your original, and flags what it cannot support.</p>
        </div>
        <div className="flex gap-1.5" aria-hidden><span className="h-1.5 w-16 rounded-full bg-ash" /><span className="h-1.5 w-10 rounded-full bg-sage" /><span className="h-1.5 w-6 rounded-full bg-sea" /></div>
      </div>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {intro && <p className="mt-1 mb-6 text-sm text-muted">{intro}</p>}
          {children}
          {footer && <p className="mt-6 text-sm text-muted">{footer}</p>}
        </div>
      </main>
    </div>
  );
}

function useForm(submit) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { error: err } = await submit(Object.fromEntries(new FormData(e.currentTarget))) ?? {};
      if (err) setError(err.message);
    } catch { setError('Sign-in could not be reached. Check your connection and try again.'); } finally { setBusy(false); }
  };
  return { error, busy, onSubmit };
}
const Email = () => <Field label="Email">{(p) => <Input {...p} name="email" type="email" autoComplete="email" required />}</Field>;
const Password = ({ isNew, label = 'Password' }) => (
  <Field label={label} hint={isNew ? 'At least 8 characters.' : undefined}>{(p) => <Input {...p} name="password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} minLength={isNew ? 8 : undefined} required />}</Field>
);
const FormError = ({ children }) => (children ? <Notice tone="bad">{children}</Notice> : null);

export function Login() {
  const f = useForm(({ email, password }) => supabase.auth.signInWithPassword({ email, password }));
  return (
    <Frame title="Log in" intro="Welcome back." footer={<>New here? <Link className={link} to="/signup">Create an account</Link></>}>
      <form className="space-y-4" onSubmit={f.onSubmit}>
        <Email /><Password /><FormError>{f.error}</FormError>
        <Button type="submit" busy={f.busy} className="w-full">Log in</Button>
        <p className="text-sm"><Link className={link} to="/forgot-password">Forgot your password?</Link></p>
      </form>
    </Frame>
  );
}

export function SignUp() {
  const [sent, setSent] = useState('');
  const f = useForm(async ({ email, password, fullName }) => {
    const r = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/dashboard` } });
    if (!r.error && !r.data.session) setSent(email);
    return r;
  });
  if (sent) return <Frame title="Check your email" footer={<Link className={link} to="/login">Back to log in</Link>}><Notice tone="good" className="mt-4">We sent a confirmation link to {sent}. Open it to finish creating your account.</Notice></Frame>;
  return (
    <Frame title="Create your account" intro="Start with one master resume." footer={<>Already have an account? <Link className={link} to="/login">Log in</Link></>}>
      <form className="space-y-4" onSubmit={f.onSubmit}>
        <Field label="Full name">{(p) => <Input {...p} name="fullName" autoComplete="name" maxLength={200} required />}</Field>
        <Email /><Password isNew /><FormError>{f.error}</FormError>
        <Button type="submit" busy={f.busy} className="w-full">Create account</Button>
      </form>
    </Frame>
  );
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const f = useForm(async ({ email }) => {
    const r = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (!r.error) setSent(true);
    return r;
  });
  return (
    <Frame title="Reset your password" intro="We will email you a link to set a new one." footer={<Link className={link} to="/login">Back to log in</Link>}>
      {sent ? <Notice tone="good">If that address has an account, a reset link is on its way.</Notice> : (
        <form className="space-y-4" onSubmit={f.onSubmit}><Email /><FormError>{f.error}</FormError><Button type="submit" busy={f.busy} className="w-full">Send reset link</Button></form>
      )}
    </Frame>
  );
}

// The emailed link signs the user in, which is what authorises the change.
export function ResetPassword() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const f = useForm(async ({ password }) => {
    const r = await supabase.auth.updateUser({ password });
    if (!r.error) navigate('/dashboard');
    return r;
  });
  if (loading) return <Loading />;
  return (
    <Frame title="Choose a new password" intro={user ? `For ${user.email}` : undefined}>
      {user ? (
        <form className="space-y-4" onSubmit={f.onSubmit}><Password isNew label="New password" /><FormError>{f.error}</FormError><Button type="submit" busy={f.busy} className="w-full">Save password</Button></form>
      ) : <Notice tone="warn" className="mt-4">This link has expired or was already used. <Link className={link} to="/forgot-password">Request a new one</Link>.</Notice>}
    </Frame>
  );
}
