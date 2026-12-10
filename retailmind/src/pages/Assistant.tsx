import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, BookOpen, CheckCircle2, ChevronDown, ClipboardPlus, Database, ShieldCheck, Sparkles, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { MiniChart } from '@/components/charts/MiniChart.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card } from '@/components/ui/card.tsx';
import { PermissionNote } from '@/components/ui/states.tsx';
import { SUGGESTED_QUESTIONS, type AssistantAnswer, type Insight } from '@/ai/schema.ts';
import { useAssistant } from '@/ai/useAssistant.ts';
import { fmt } from '@/domain/format.ts';
import type { PurchaseOrder } from '@/domain/types.ts';
import { DraftPoConfirm } from '@/features/procurement/DraftPoConfirm.tsx';
import { cn } from '@/lib/cn.ts';
import { duration, ease, fadeUp, stagger, t } from '@/motion/tokens.ts';

type Message =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; answer: AssistantAnswer; created?: PurchaseOrder[] }
  | { id: number; role: 'error'; text: string };

function TypingIndicator() {
  return (
    <div className="flex items-center gap-3" role="status" aria-label="Assistant is retrieving records and preparing an answer">
      <AssistantAvatar />
      <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm border border-line bg-surface px-4 py-3">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-1.5 rounded-full bg-muted"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </div>
  );
}

function AssistantAvatar() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-accent" aria-hidden>
      <Sparkles className="size-4" />
    </span>
  );
}

function InsightCard({ insight, defaultOpen }: { insight: Insight; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <motion.li variants={fadeUp} className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-ink">{insight.title}</p>
          {!open && <p className="mt-0.5 line-clamp-1 text-xs text-muted">{insight.detail}</p>}
        </div>
        {insight.metric && (
          <span className="shrink-0 text-right">
            <span className="block text-[11px] text-muted">{insight.metric.label}</span>
            <span className="num text-sm font-semibold">{insight.metric.value}</span>
          </span>
        )}
        <ChevronDown className={cn('mt-0.5 size-4 shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: duration.card + 0.05, ease: ease.inOut }} className="overflow-hidden">
            <div className="border-t border-line px-4 pb-4 pt-3">
              <p className="text-[13px] leading-relaxed text-ink/80">{insight.detail}</p>
              {insight.chart && <div className="mt-3"><MiniChart {...insight.chart} /></div>}
              {insight.sources.length > 0 && (
                <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <Database className="size-3.5" aria-hidden /> From:
                  {insight.sources.slice(0, 6).map((s) => (
                    <Link key={s.type + s.id} to={s.href} className="rounded bg-canvas px-1.5 py-0.5 text-ink/80 hover:text-brand hover:underline">{s.label}</Link>
                  ))}
                  {insight.sources.length > 6 && <span>+{insight.sources.length - 6} more</span>}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

function AnswerView({ msg, onFollowUp, onCreated }: { msg: Extract<Message, { role: 'assistant' }>; onFollowUp: (q: string) => void; onCreated: (pos: PurchaseOrder[]) => void }) {
  const { can } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const a = msg.answer;
  const abstained = a.grounding === 'abstained';
  return (
    <div className="flex items-start gap-3">
      <AssistantAvatar />
      <motion.div className="min-w-0 flex-1" variants={stagger(0.06)} initial="hidden" animate="show">
        <motion.div variants={fadeUp} className={cn('rounded-2xl rounded-tl-sm border px-4 py-3', abstained ? 'border-warning/30 bg-warning-soft/50' : 'border-line bg-surface')}>
          {abstained && <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#8a5a12]"><TriangleAlert className="size-3.5" aria-hidden /> Outside what your records can answer</p>}
          <p className="text-sm leading-relaxed text-ink">{a.summary}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
            {!abstained && (
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="size-3.5 text-brand" aria-hidden />
                {a.generatedBy === 'llm' ? 'Worded by AI; every number checked against your records' : 'Computed directly from your records'}
              </span>
            )}
            {a.period && <span>· {a.period}</span>}
            <span>· As of {fmt.dateTime(a.asOf)}</span>
          </div>
        </motion.div>

        {a.insights.length > 0 && (
          <motion.ul variants={stagger(0.05)} className="mt-3 flex flex-col gap-2">
            {a.insights.map((ins, i) => <InsightCard key={ins.id} insight={ins} defaultOpen={i === 0 && a.insights.length <= 2} />)}
          </motion.ul>
        )}

        {a.action && !msg.created && (
          <motion.div variants={fadeUp} className="mt-3 rounded-[var(--radius-lg)] border border-brand/25 bg-soft/60 p-4">
            <p className="text-sm font-semibold">Suggested action</p>
            <p className="mt-0.5 text-[13px] text-ink/80">{a.action.description}</p>
            {can('po:create') ? (
              <Button size="sm" className="mt-3" onClick={() => setConfirming(true)}><ClipboardPlus /> {a.action.label}</Button>
            ) : (
              <div className="mt-3"><PermissionNote>Your role can’t create purchase orders. Share this with a manager.</PermissionNote></div>
            )}
            <DraftPoConfirm plans={a.action.orders} open={confirming} onOpenChange={setConfirming} onCreated={onCreated} />
          </motion.div>
        )}
        {msg.created && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={t.card} className="mt-3 flex items-start gap-2 rounded-[var(--radius-lg)] border border-brand/25 bg-success-soft p-3 text-[13px]" role="status">
            <CheckCircle2 className="mt-0.5 size-4 text-brand" aria-hidden />
            <p>
              Created {msg.created.map((p, i) => (
                <span key={p.id}>{i > 0 && ', '}<Link className="num font-medium text-brand hover:underline" to={`/app/procurement?po=${p.id}`}>{p.poNumber}</Link></span>
              ))} as draft{msg.created.length === 1 ? '' : 's'}. Nothing has been sent to suppliers.
            </p>
          </motion.div>
        )}

        {a.sources.length > 0 && (
          <motion.div variants={fadeUp} className="mt-2">
            <button onClick={() => setShowSources((s) => !s)} aria-expanded={showSources} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink">
              <BookOpen className="size-3.5" aria-hidden /> {a.sources.length} source{a.sources.length === 1 ? '' : 's'}
              <ChevronDown className={cn('size-3.5 transition-transform', showSources && 'rotate-180')} aria-hidden />
            </button>
            <AnimatePresence initial={false}>
              {showSources && (
                <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={t.card} className="mt-1.5 flex flex-wrap gap-1.5 overflow-hidden">
                  {a.sources.map((s) => (
                    <li key={s.type + s.id}><Link to={s.href} className="inline-flex rounded-md border border-line bg-surface px-2 py-1 text-xs hover:border-brand hover:text-brand">{s.label}</Link></li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {a.followUps.length > 0 && (
          <motion.div variants={fadeUp} className="mt-3 flex flex-wrap gap-1.5">
            {a.followUps.map((q) => (
              <button key={q} onClick={() => onFollowUp(q)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink/80 transition-colors hover:border-brand hover:text-brand">{q}</button>
            ))}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

export default function Assistant() {
  const { profile } = useAuth();
  const { ask, ready, mode } = useAssistant();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: document.documentElement.dataset.motion === 'reduced' ? 'auto' : 'smooth', block: 'end' });
  }, [messages, busy]);

  const send = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setInput('');
    setMessages((m) => [...m, { id: nextId.current++, role: 'user', text: question }]);
    setBusy(true);
    try {
      const answer = await ask(question);
      setMessages((m) => [...m, { id: nextId.current++, role: 'assistant', answer }]);
    } catch (e) {
      setMessages((m) => [...m, { id: nextId.current++, role: 'error', text: e instanceof Error ? e.message : 'The assistant couldn’t answer. Try again.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Retail assistant"
        description="Ask about sales, stock, demand and suppliers. Answers are computed from your workspace’s records and cite them."
        actions={<Badge tone="brand"><ShieldCheck /> {mode === 'demo' ? 'Built-in analyst · runs on your data in this browser' : 'Server-side · your permissions apply'}</Badge>}
      />
      <Card className="flex min-h-[560px] flex-col overflow-hidden">
        <div className="scrollbar-thin flex-1 overflow-y-auto p-4 sm:p-6" aria-live="polite" aria-busy={busy}>
          {messages.length === 0 ? (
            <motion.div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center" initial="hidden" animate="show" variants={stagger(0.08)}>
              <motion.div variants={fadeUp} className="relative">
                <span className="grid size-14 place-items-center rounded-2xl bg-ink text-accent shadow-[var(--shadow-raised)]"><Sparkles className="size-6" aria-hidden /></span>
              </motion.div>
              <motion.h2 variants={fadeUp} className="mt-5 text-xl font-bold">Hi {profile?.fullName.split(' ')[0]}, what would you like to know?</motion.h2>
              <motion.p variants={fadeUp} className="mt-1.5 text-sm text-muted">
                I read your products, orders, purchase orders and suppliers, show my sources, and never change anything without your confirmation.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button key={q} onClick={() => send(q)} disabled={!ready} className="rounded-[var(--radius-md)] border border-line bg-surface px-3.5 py-2.5 text-left text-[13px] text-ink/85 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-px hover:border-brand/40 hover:shadow-[var(--shadow-card)] disabled:opacity-50">
                    {q}
                  </button>
                ))}
              </motion.div>
            </motion.div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-5">
              {messages.map((m) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={t.card}>
                  {m.role === 'user' ? (
                    <div className="flex justify-end"><p className="max-w-[80%] rounded-2xl rounded-tr-sm bg-ink px-4 py-2.5 text-sm text-white">{m.text}</p></div>
                  ) : m.role === 'error' ? (
                    <div className="flex items-start gap-3"><AssistantAvatar /><p role="alert" className="rounded-2xl rounded-tl-sm border border-error/30 bg-error-soft px-4 py-2.5 text-sm text-[#a33434]">{m.text}</p></div>
                  ) : (
                    <AnswerView
                      msg={m}
                      onFollowUp={send}
                      onCreated={(pos) => setMessages((ms) => ms.map((x) => (x.id === m.id && x.role === 'assistant' ? { ...x, created: pos } : x)))}
                    />
                  )}
                </motion.div>
              ))}
              <AnimatePresence>{busy && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><TypingIndicator /></motion.div>}</AnimatePresence>
              <div ref={endRef} />
            </div>
          )}
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); void send(input); }}
          className="border-t border-line bg-canvas/60 p-3 sm:p-4"
        >
          <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[var(--radius-lg)] border border-line bg-surface p-1.5 pl-3.5 transition-[border-color,box-shadow] duration-150 focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgb(82_183_136/0.25)]">
            <label htmlFor="assistant-input" className="sr-only">Ask a question</label>
            <textarea
              id="assistant-input"
              rows={1}
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(input); } }}
              placeholder={ready ? 'Ask about replenishment, best sellers, suppliers…' : 'Loading your data…'}
              className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-muted/70 focus-visible:outline-none"
            />
            <Button type="submit" size="icon" disabled={!input.trim() || busy || !ready} loading={busy} aria-label="Send question">
              {!busy && <ArrowUp />}
            </Button>
          </div>
          <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted">The assistant can be wrong about questions outside your records. Actions always need your confirmation.</p>
        </form>
      </Card>
    </>
  );
}
