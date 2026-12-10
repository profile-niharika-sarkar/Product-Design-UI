import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { Logo } from '@/components/brand/Logo.tsx';
import { Button } from '@/components/ui/button.tsx';
import { color } from '@/theme/colors.ts';
import { Field, Input } from '@/components/ui/form.tsx';
import { useRepository } from '@/data/RepositoryContext.tsx';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/domain/permissions.ts';
import { Stagger, StaggerItem } from '@/motion/primitives.tsx';
import { duration, ease } from '@/motion/tokens.ts';

const schema = z.object({
  email: z.email({ error: 'Enter a valid email address.' }),
  password: z.string().min(8, { error: 'Passwords are at least 8 characters.' }),
});
type FormValues = z.infer<typeof schema>;

export default function Login() {
  const { profile, signIn } = useAuth();
  const repo = useRepository();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/app';
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  if (profile && !pending) return <Navigate to={from} replace />;

  const go = async (key: string, run: () => Promise<unknown>) => {
    setPending(key);
    setError(null);
    try {
      await run();
      navigate(from, { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed. Try again.');
      setPending(null);
    }
  };

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="on-dark relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-32 size-[480px] rounded-full bg-brand opacity-70 blur-[110px]" />
        <div className="relative"><Logo tone="light" /></div>
        <div className="relative mt-auto max-w-md">
          <p className="type-page">Make every retail decision <span className="text-accent">smarter.</span></p>
          <p className="mt-4 text-[15px] text-white/70">Stock, sales, forecasts and suppliers in one workspace, with an assistant that only answers from your records.</p>
        </div>
        <svg aria-hidden className="pointer-events-none absolute -right-20 top-24 w-[520px] opacity-30" viewBox="0 0 400 200" fill="none">
          <motion.path d="M0 170 C 60 160, 90 120, 140 128 S 220 80, 270 70 S 350 30, 400 20" stroke={color.lime} strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: ease.out }} />
          <path d="M0 185 C 60 180, 100 160, 150 162 S 230 130, 280 126 S 350 100, 400 96" stroke="#ffffff" strokeOpacity=".25" strokeDasharray="4 6" strokeWidth="2" />
        </svg>
      </aside>

      <main className="flex items-center justify-center p-5 sm:p-10">
        <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.page, ease: ease.out }}>
          <Link to="/" className="mb-8 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden /> Back to home</Link>
          <div className="lg:hidden"><Logo /></div>
          <h1 className="type-page mt-6 lg:mt-0">Sign in to RetailMind</h1>

          {error && <p role="alert" className="mt-4 rounded-lg border border-error/30 bg-error-soft px-3 py-2 text-[13px] text-error-ink">{error}</p>}

          {repo.mode === 'demo' ? (
            <>
              <p className="mt-2 text-sm text-muted">This is the demo workspace for Navrang Market. Pick a person to see what their role can do. Changes are saved in this browser.</p>
              <Stagger className="mt-6 space-y-2.5" step={0.05}>
                {repo.demoProfiles().map((p) => (
                  <StaggerItem key={p.id}>
                    <button
                      type="button"
                      disabled={!!pending}
                      onClick={() => go(p.id, () => signIn({ kind: 'demo', profileId: p.id }))}
                      className="group flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-3.5 text-left transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-brand/40 hover:shadow-[var(--shadow-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
                    >
                      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-soft text-sm font-semibold text-brand">{p.fullName.split(' ').map((n) => n[0]).join('')}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{p.fullName} <span className="font-normal text-muted">· {ROLE_LABELS[p.role]}</span></span>
                        <span className="block text-[13px] text-muted">{ROLE_DESCRIPTIONS[p.role]}</span>
                      </span>
                      {pending === p.id ? <span className="size-4 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-label="Signing in" /> : <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />}
                    </button>
                  </StaggerItem>
                ))}
              </Stagger>
            </>
          ) : (
            <form className="mt-6 space-y-4" noValidate onSubmit={form.handleSubmit((v) => go('password', () => signIn({ kind: 'password', ...v })))}>
              <Field label="Email" error={form.formState.errors.email?.message} required>
                {(ids) => <Input type="email" autoComplete="email" {...ids} {...form.register('email')} />}
              </Field>
              <Field label="Password" error={form.formState.errors.password?.message} required>
                {(ids) => <Input type="password" autoComplete="current-password" {...ids} {...form.register('password')} />}
              </Field>
              <Button type="submit" className="w-full" loading={pending === 'password'}>Sign in</Button>
              <p className="text-xs text-muted">Accounts are created by your workspace admin.</p>
            </form>
          )}
        </motion.div>
      </main>
    </div>
  );
}
