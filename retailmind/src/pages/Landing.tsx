import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, Bell, Bot, Boxes, ChartLine, Check, ClipboardList, FileDown, Lock, Menu, PackageSearch, ShieldCheck, Sparkles, Truck, X, type LucideIcon,
} from 'lucide-react';
import { forwardRef, useState, type AnchorHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo.tsx';
import { Button } from '@/components/ui/button.tsx';
import { HASH_ROUTER } from '@/lib/env.ts';
import { Reveal } from '@/motion/primitives.tsx';
import { color } from '@/theme/colors.ts';
import { duration, ease } from '@/motion/tokens.ts';

/*
 * Public landing page. Deliberately light: no data adapter, no chart library.
 * The hero preview is an illustration drawn in SVG, labelled as such, so the
 * page never presents invented numbers as real results.
 */

const NAV = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#assistant', label: 'Assistant' },
  { href: '#security', label: 'Security' },
];

/**
 * In-page section link. Scrolls itself instead of relying on the URL hash,
 * which the hash-routed standalone build uses for routes.
 */
const SectionLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(({ to, onClick, ...props }, ref) => (
  <a
    ref={ref}
    href={HASH_ROUTER ? undefined : `#${to}`}
    role={HASH_ROUTER ? 'link' : undefined}
    tabIndex={0}
    {...props}
    onClick={(e) => {
      onClick?.(e);
      e.preventDefault();
      const el = document.getElementById(to);
      if (!el) return;
      const reduce = document.documentElement.dataset.motion === 'reduced';
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (!HASH_ROUTER) history.replaceState(history.state, '', `#${to}`);
    }}
    onKeyDown={(e) => {
      if (HASH_ROUTER && e.key === 'Enter') (e.currentTarget as HTMLAnchorElement).click();
    }}
  />
));
SectionLink.displayName = 'SectionLink';

export default function Landing() {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <SectionLink to="top" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip to content</SectionLink>
      <SiteHeader />
      <main id="top">
        <Hero />
        <Connects />
        <Problem />
        <Features />
        <HowItWorks />
        <ForecastSection />
        <AssistantSection />
        <WorkflowSection />
        <SecuritySection />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="on-dark sticky top-0 z-40 border-b border-white/10 bg-ink/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link to="/" aria-label="RetailMind home"><Logo tone="light" /></Link>
        <nav aria-label="Main" className="ml-4 hidden gap-6 md:flex">
          {NAV.map((n) => <SectionLink key={n.href} to={n.href.slice(1)} className="type-label text-[#94A3B8] transition-colors duration-150 hover:text-white">{n.label}</SectionLink>)}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Button asChild variant="ghost-dark" size="sm" className="border-transparent"><Link to="/login">Sign in</Link></Button>
          <Button asChild variant="accent" size="sm"><Link to="/app">Explore Dashboard</Link></Button>
        </div>
        <Button variant="ghost-dark" size="icon" className="ml-auto border-transparent md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="landing-menu" onClick={() => setOpen((o) => !o)}>
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      {open && (
        <motion.nav id="landing-menu" aria-label="Main" className="border-t border-white/10 bg-ink px-5 py-3 text-white md:hidden" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.dropdown, ease: ease.out }}>
          {NAV.map((n) => <SectionLink key={n.href} to={n.href.slice(1)} onClick={() => setOpen(false)} className="block py-2.5 text-[15px]">{n.label}</SectionLink>)}
          <div className="mt-2 flex gap-2 border-t border-white/10 pt-3">
            <Button asChild variant="ghost-dark" size="sm" className="flex-1"><Link to="/login">Sign in</Link></Button>
            <Button asChild variant="accent" size="sm" className="flex-1"><Link to="/app">Explore Dashboard</Link></Button>
          </div>
        </motion.nav>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="on-dark relative overflow-hidden bg-ink text-white" aria-labelledby="hero-title">
      {/* Quiet structure: a faint grid and one teal glow. No particles, no heavy glass. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[560px] rounded-full bg-brand opacity-60 blur-[120px]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 md:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pb-28">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: ease.out }}>
          <p className="type-meta inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-accent">
            <Sparkles className="size-3.5" aria-hidden /> Intelligent Retail. In Motion.
          </p>
          <h1 id="hero-title" className="type-hero mt-5">
            Turn Retail Data Into <span className="text-accent">Smarter Decisions.</span>
          </h1>
          <p className="type-body-lg mt-5 max-w-xl text-[#CBD5E1] sm:text-[17px]">
            RetailMind brings sales, stock, forecasts and suppliers into one workspace. See what’s selling, what’s about to run out and what to reorder, with every number traceable to your own records.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="accent"><Link to="/app">Explore Dashboard <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="ghost-dark"><SectionLink to="features">Discover Features</SectionLink></Button>
          </div>
          <p className="type-meta mt-4 text-[#94A3B8]">Opens a demo workspace with sample data. No sign-up needed.</p>
        </motion.div>
        <HeroPreview />
      </div>
    </section>
  );
}

function HeroPreview() {
  const reduce = useReducedMotion();
  const bars = [0.55, 0.8, 0.42, 0.66, 0.9, 0.5];
  return (
    <motion.figure
      className="relative"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: ease.out, delay: 0.15 }}
    >
      <div className="rounded-[20px] border border-white/10 bg-ink-800 p-4 shadow-[0_40px_80px_-24px_rgb(0_0_0/0.6)] sm:p-5">
        <div className="flex items-center gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2.5" aria-hidden>
          {['Revenue', 'Gross profit', 'Stockout risk'].map((k, i) => (
            <motion.div key={k} className="rounded-xl border border-white/10 bg-white/[0.03] p-3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * 0.07, duration: 0.3, ease: ease.out }}>
              <p className="type-meta text-[#94A3B8]">{k}</p>
              <div className={`mt-2 h-3 rounded ${i === 2 ? 'w-8 bg-warning/60' : 'w-16 bg-white/85'}`} />
              <div className={`mt-2 h-2 w-10 rounded ${i === 2 ? 'bg-white/10' : 'bg-accent/70'}`} />
            </motion.div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-[1.6fr_1fr] gap-2.5" aria-hidden>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="type-meta text-[#94A3B8]">Demand forecast</p>
            <svg viewBox="0 0 240 110" className="mt-2 w-full">
              <path d="M150 58 C 175 50, 200 40, 240 30 L 240 70 C 200 76, 175 82, 150 80 Z" fill={color.lime} fillOpacity=".18" />
              <motion.path d="M0 86 C 25 80, 40 90, 60 76 S 100 70, 120 66 S 140 60, 150 68" fill="none" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round"
                initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 0.55, ease: ease.out }} />
              <motion.path d="M150 68 C 175 64, 200 56, 240 50" fill="none" stroke={color.lime} strokeWidth="2.2" strokeDasharray="5 5" strokeLinecap="round"
                initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 1.3 }} />
              <line x1="150" x2="150" y1="10" y2="104" stroke="#94A3B8" strokeOpacity=".6" strokeDasharray="2 4" />
              <text x="146" y="16" textAnchor="end" fontSize="9" fill="#94A3B8">History</text>
              <text x="154" y="16" fontSize="9" fill="#94A3B8">Forecast</text>
            </svg>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="type-meta text-[#94A3B8]">Sales by category</p>
            <div className="mt-3 flex h-[78px] items-end gap-1.5">
              {bars.map((b, i) => (
                <motion.span key={i} className={`flex-1 rounded-t-[4px] ${i === 4 ? 'bg-accent' : 'bg-[#2A9D8F]'}`} style={{ height: `${b * 100}%`, transformOrigin: 'bottom' }}
                  initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.6 + i * 0.05, duration: 0.5, ease: ease.out }} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <motion.div
        className="absolute -bottom-10 -left-4 hidden max-w-[240px] rounded-xl border border-white/10 bg-brand p-3 text-[13px] text-white shadow-[0_20px_40px_-12px_rgb(0_0_0/0.5)] sm:block"
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.3, ease: ease.out }}
      >
        <p className="flex items-center gap-1.5 font-semibold"><Bot className="size-4 text-accent" aria-hidden /> Assistant</p>
        <p className="mt-1 text-white/75">Answers cite the products, orders and suppliers they come from.</p>
      </motion.div>
      <figcaption className="sr-only">Illustration of the RetailMind dashboard: KPI cards, a demand forecast separating history from forecast, and sales by category.</figcaption>
    </motion.figure>
  );
}

function Connects() {
  const items: [LucideIcon, string][] = [[ChartLine, 'Sales'], [Boxes, 'Inventory'], [PackageSearch, 'Forecasts'], [Truck, 'Suppliers'], [ClipboardList, 'Purchase orders'], [FileDown, 'Reports']];
  return (
    <section aria-label="What RetailMind connects" className="border-y border-white/10 bg-brand">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-y-4 px-5 py-6 sm:grid-cols-3 md:grid-cols-6">
        {items.map(([Icon, label]) => (
          <li key={label} className="type-label flex items-center justify-center gap-2 text-white/80"><Icon className="size-4 text-accent" aria-hidden />{label}</li>
        ))}
      </ul>
    </section>
  );
}

function SectionHeading({ eyebrow, title, body, id }: { eyebrow: string; title: string; body?: string; id: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">{eyebrow}</p>
      <h2 id={id} className="type-page mt-3">{title}</h2>
      {body && <p className="mt-4 text-[16px] leading-relaxed text-muted">{body}</p>}
    </div>
  );
}

function Problem() {
  const pains = [
    { t: 'Stock decisions made on gut feel', b: 'Reorders happen when a shelf looks empty, not when the numbers say demand will outrun supply.' },
    { t: 'Reports that arrive too late', b: 'Spreadsheets get stitched together weekly, so slow movers and late suppliers are spotted after the damage.' },
    { t: 'AI answers you can’t check', b: 'Generic chatbots sound confident but can’t show where a number came from, so nobody acts on them.' },
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="problem-title">
      <Reveal><SectionHeading id="problem-title" eyebrow="The problem" title="Retail teams have the data. They don’t have the answers in time." /></Reveal>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {pains.map((p, i) => (
          <Reveal key={p.t} delay={i * 0.06}>
            <div className="h-full rounded-[var(--radius-lg)] border border-line bg-surface p-6">
              <p className="font-display text-lg font-semibold">{p.t}</p>
              <p className="mt-2 text-[15px] text-muted">{p.b}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const items: { icon: LucideIcon; t: string; b: string }[] = [
    { icon: ChartLine, t: 'Live dashboard', b: 'Revenue, profit, orders, basket size, stock value and stockout risk, each compared with the previous period.' },
    { icon: Boxes, t: 'Inventory control', b: 'Reorder points and safety stock from real demand. Adjust stock and every metric updates at once.' },
    { icon: PackageSearch, t: 'Demand forecasting', b: '28-day forecasts with an 80% range, backtested so you know how far to trust them.' },
    { icon: Truck, t: 'Supplier performance', b: 'On-time rate, lead times and overdue orders for each supplier, side by side.' },
    { icon: ClipboardList, t: 'Procurement workflow', b: 'Purchase orders move from draft to closed, with partial receipts booked straight into stock.' },
    { icon: Bot, t: 'Grounded assistant', b: 'Ask in plain English. Answers come from your records, list their sources, and never take action without you.' },
    { icon: Bell, t: 'Notifications', b: 'Stockouts, late deliveries and received orders surface as they happen, with a link to act.' },
    { icon: FileDown, t: 'Reports', b: 'Sales, valuation, reorder and supplier reports as CSV, built from current data.' },
    { icon: ShieldCheck, t: 'Roles and permissions', b: 'Admins, managers, analysts and viewers each see and do exactly what their role allows.' },
  ];
  return (
    <section id="features" className="scroll-mt-20 bg-surface py-20" aria-labelledby="features-title">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal><SectionHeading id="features-title" eyebrow="Features" title="Everything a store team needs to decide, in one place" body="Each module reads from the same records, so a stock adjustment, a sale or a delivery shows up everywhere it matters." /></Reveal>
        <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((f, i) => (
            <Reveal key={f.t} delay={(i % 3) * 0.05}>
              <f.icon className="size-5 text-brand" aria-hidden />
              <h3 className="type-card mt-3">{f.t}</h3>
              <p className="mt-1.5 text-[15px] text-muted">{f.b}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { t: 'Connect your records', b: 'Products, sales and suppliers live in Postgres, protected by row-level security for each organisation.' },
    { t: 'RetailMind does the maths', b: 'Demand, safety stock, reorder points and supplier reliability are calculated from that history.' },
    { t: 'Your team decides', b: 'Recommendations come with their reasoning. Raising an order is always a confirmed, human step.' },
  ];
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20" aria-labelledby="how-title">
      <Reveal><SectionHeading id="how-title" eyebrow="How it works" title="From raw records to a confident decision" /></Reveal>
      <ol className="mt-12 grid gap-6 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.t} delay={i * 0.08}>
            <li className="relative h-full rounded-[var(--radius-lg)] border border-line bg-surface p-6">
              <span className="num grid size-8 place-items-center rounded-full bg-ink text-sm text-white">{i + 1}</span>
              <p className="mt-4 font-display text-lg font-semibold">{s.t}</p>
              <p className="mt-2 text-[15px] text-muted">{s.b}</p>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function ForecastSection() {
  const reduce = useReducedMotion();
  return (
    <section className="on-dark bg-brand py-20 text-white" aria-labelledby="forecast-title">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-2">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">Forecasting</p>
          <h2 id="forecast-title" className="type-page mt-3">Forecasts that show their uncertainty</h2>
          <p className="type-body-lg mt-4 text-white/75">Every forecast separates what happened from what’s expected, shows an 80% range, and reports its accuracy on the last two weeks it didn’t see. Forecasts are recalculated from stored history when you open them, not streamed live.</p>
          <ul className="mt-6 space-y-2.5 text-[15px]">
            {['Trend plus day-of-week pattern', 'Range widens the further ahead it looks', 'Turns into a reorder quantity you can act on'].map((t) => (
              <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{t}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <figure className="rounded-[20px] border border-white/10 bg-ink/40 p-5">
            <svg viewBox="0 0 480 240" className="w-full" role="img" aria-label="Illustration: solid history line, then a dashed forecast line inside a widening shaded range.">
              {[40, 90, 140, 190].map((y) => <line key={y} x1="0" x2="480" y1={y} y2={y} stroke="#fff" strokeOpacity=".06" />)}
              <motion.path d="M290 120 C 340 112, 400 100, 480 88 L 480 168 C 400 160, 340 150, 290 140 Z" fill={color.lime} fillOpacity=".16"
                initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.7, duration: 0.5 }} />
              <motion.path d="M0 170 C 30 150, 50 175, 80 158 S 130 150, 160 140 S 210 148, 240 128 S 270 126, 290 130" fill="none" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round"
                initial={reduce ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: ease.out }} />
              <motion.path d="M290 130 C 340 124, 400 114, 480 128" fill="none" stroke={color.lime} strokeWidth="2.5" strokeDasharray="6 6" strokeLinecap="round"
                initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 1.1, duration: 0.4 }} />
              <line x1="290" x2="290" y1="20" y2="220" stroke="#fff" strokeOpacity=".4" strokeDasharray="3 5" />
              <text x="282" y="30" textAnchor="end" fontSize="12" fill="#fff" fillOpacity=".7">History</text>
              <text x="298" y="30" fontSize="12" fill="#fff" fillOpacity=".7">Forecast · 80% range</text>
            </svg>
            <figcaption className="mt-3 text-xs text-white/50">Illustration. The app draws this from each product’s real sales history.</figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

function AssistantSection() {
  return (
    <section id="assistant" className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-12 px-5 py-20 lg:grid-cols-2" aria-labelledby="assistant-title">
      <Reveal className="order-2 lg:order-1">
        <div className="space-y-3 rounded-[20px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-sm text-white">Which products should I reorder this week?</div>
          <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-line px-4 py-3 text-sm">
            <p className="font-medium">An answer built from your inventory records</p>
            <p className="mt-1 text-muted">Lists each product below its reorder point, the forecast demand behind it and a suggested quantity.</p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
              {['Sources: products', 'sales history', 'open POs'].map((s) => <span key={s} className="rounded-full bg-soft px-2 py-0.5 text-brand">{s}</span>)}
            </div>
            <div className="mt-3 rounded-lg border border-dashed border-line p-2.5 text-xs text-muted">Create draft purchase orders? <span className="font-medium text-ink">Waits for your confirmation.</span></div>
          </div>
        </div>
      </Reveal>
      <Reveal className="order-1 lg:order-2">
        <SectionHeading id="assistant-title" eyebrow="AI assistant" title="An assistant that shows its working" body="The assistant answers from your organisation’s records and nothing else. If the data can’t answer a question, it says so. It can propose an action, but only your confirmation creates anything, and it reports success only after the database does." />
      </Reveal>
    </section>
  );
}

function WorkflowSection() {
  const steps = ['Draft', 'Submitted', 'Confirmed', 'Partially received', 'Received', 'Closed'];
  return (
    <section className="bg-surface py-20" aria-labelledby="workflow-title">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal><SectionHeading id="workflow-title" eyebrow="Procurement" title="Purchase orders with a clear path to the shelf" body="Each step is saved before the screen moves on. Receipts, even partial ones, go straight into stock with a full history." /></Reveal>
        <Reveal delay={0.08}>
          <ol className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {steps.map((s, i) => (
              <li key={s} className="rounded-xl border border-line bg-canvas p-4">
                <span className="num text-xs text-muted">0{i + 1}</span>
                <p className="mt-1 text-sm font-semibold">{s}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}

function SecuritySection() {
  const roles = [
    ['Admin', 'Everything, including team roles'],
    ['Operations manager', 'Stock, products and purchase orders'],
    ['Analyst', 'Read everything, export, ask the assistant'],
    ['Viewer', 'Read-only dashboards'],
  ];
  return (
    <section id="security" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20" aria-labelledby="security-title">
      <div className="grid gap-12 lg:grid-cols-2">
        <Reveal><SectionHeading id="security-title" eyebrow="Security" title="Permissions enforced in the database, not just the interface" body="Row-level security keeps every organisation’s data separate. Stock and purchase order changes go through database functions that check the caller’s role and write an audit trail. API keys for the assistant stay on the server." /></Reveal>
        <Reveal delay={0.08}>
          <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
            {roles.map(([r, d]) => (
              <li key={r} className="flex items-center gap-3 p-4">
                <Lock className="size-4 text-brand" aria-hidden />
                <span className="text-sm font-semibold">{r}</span>
                <span className="ml-auto text-right text-[13px] text-muted">{d}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="px-5 pb-20" aria-labelledby="cta-title">
      <Reveal>
        <div className="on-dark relative mx-auto max-w-6xl overflow-hidden rounded-[24px] bg-ink px-6 py-14 text-center text-white sm:px-12">
          <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/2 size-[420px] -translate-x-1/2 rounded-full bg-brand opacity-70 blur-[100px]" />
          <div className="relative">
            <h2 id="cta-title" className="type-page">Make every retail decision <span className="text-accent">smarter.</span></h2>
            <p className="type-body-lg mx-auto mt-4 max-w-xl text-[#CBD5E1]">Open the demo workspace for a fictional Bengaluru grocer, Navrang Market, and try it as an admin, manager, analyst or viewer.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" variant="accent"><Link to="/app">Explore Dashboard <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="ghost-dark"><SectionLink to="features">Discover Features</SectionLink></Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="on-dark bg-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center">
        <Logo tone="light" />
        <p className="type-meta text-[#94A3B8] sm:ml-auto">Demo product. Navrang Market and its data are fictional.</p>
      </div>
    </footer>
  );
}
