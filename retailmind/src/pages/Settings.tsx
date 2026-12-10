import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card, CardBody, CardHeader } from '@/components/ui/card.tsx';
import { Select } from '@/components/ui/form.tsx';
import { ConfirmDialog } from '@/components/ui/overlay.tsx';
import { Segmented } from '@/components/ui/segmented.tsx';
import { ErrorState, PermissionNote, Skeleton } from '@/components/ui/states.tsx';
import { useToast } from '@/components/ui/toast.tsx';
import { useOrganization, useTeam, useUpdateMemberRole } from '@/data/queries.ts';
import { useRepository } from '@/data/RepositoryContext.tsx';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/domain/permissions.ts';
import type { Role } from '@/domain/types.ts';
import { useMotionPreference, type MotionPreference } from '@/motion/MotionProvider.tsx';

const ROLES: Role[] = ['admin', 'manager', 'analyst', 'viewer'];

export default function Settings() {
  const { profile, can } = useAuth();
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  const org = useOrganization();
  const team = useTeam();
  const updateRole = useUpdateMemberRole();
  const motion = useMotionPreference();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const isAdmin = can('settings:manage');

  const changeRole = async (id: string, role: Role) => {
    try {
      await updateRole.mutateAsync({ id, role });
    } catch {
      /* the mutation's onError toast explains the failure */
    }
  };

  const reset = async () => {
    setResetting(true);
    try {
      await repo.resetDemo();
      await qc.invalidateQueries();
      toast.success('Demo data restored', 'Stock, purchase orders and notifications are back to their original state.');
      setConfirmReset(false);
    } catch (e) {
      toast.error('Couldn’t reset the demo', e instanceof Error ? e.message : undefined);
    } finally {
      setResetting(false);
    }
  };

  return (
    <>
      <PageHeader title="Settings" description="Your profile, team access and display preferences." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Profile" />
          <CardBody className="space-y-3 text-sm">
            <Row label="Name" value={profile?.fullName} />
            <Row label="Email" value={profile?.email} />
            <Row label="Role" value={profile ? <Badge tone="brand">{ROLE_LABELS[profile.role]}</Badge> : null} />
            <p className="text-[13px] text-muted">{profile ? ROLE_DESCRIPTIONS[profile.role] : ''}</p>
            <Row label="Organisation" value={org.data?.name ?? '…'} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Motion" />
          <CardBody className="space-y-3">
            <p className="text-[13px] text-muted">
              Animation helps you follow changes. Reduce it if movement is distracting; essential feedback stays as simple fades. “Match system” follows your device’s reduced-motion setting.
            </p>
            <Segmented<MotionPreference>
              label="Motion preference"
              value={motion.preference}
              onChange={motion.setPreference}
              options={[{ value: 'system', label: 'Match system' }, { value: 'reduced', label: 'Reduced' }, { value: 'full', label: 'Full' }]}
            />
            <p className="text-xs text-muted" role="status">Currently: {motion.reduced ? 'reduced motion' : 'full motion'}.</p>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Team and roles" />
          <CardBody>
            {!isAdmin && <PermissionNote>Only admins can change roles. You can see who has access.</PermissionNote>}
            {team.error ? <ErrorState error={team.error} onRetry={team.refetch} /> : !team.data ? <Skeleton className="h-40" /> : (
              <ul className="divide-y divide-line">
                {team.data.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span aria-hidden className="grid size-9 place-items-center rounded-full bg-soft text-xs font-semibold text-brand">{m.fullName.split(' ').map((n) => n[0]).join('')}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{m.fullName}{m.id === profile?.id && <span className="text-muted"> (you)</span>}</p>
                      <p className="truncate text-xs text-muted">{m.email}</p>
                    </div>
                    {isAdmin && m.id !== profile?.id ? (
                      <Select aria-label={`Role for ${m.fullName}`} className="w-48" value={m.role} disabled={updateRole.isPending} onChange={(e) => changeRole(m.id, e.target.value as Role)}>
                        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </Select>
                    ) : (
                      <Badge>{ROLE_LABELS[m.role]}</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Data" />
          <CardBody className="space-y-3 text-sm">
            {repo.mode === 'demo' ? (
              <>
                <p className="text-muted">
                  You’re in the <strong className="text-ink">demo workspace</strong>. Sales history is generated from a fixed seed; your changes to stock, products, suppliers and purchase orders are saved in this browser.
                </p>
                <Button variant="secondary" onClick={() => setConfirmReset(true)}><RotateCcw /> Reset demo data</Button>
              </>
            ) : (
              <p className="text-muted">Connected to Supabase. Data is protected by row-level security and every change goes through audited database functions.</p>
            )}
          </CardBody>
        </Card>
      </div>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo data?"
        description="This restores the original sample stock, purchase orders and notifications. Changes you’ve made in this browser will be lost."
        confirmLabel="Reset data"
        tone="danger"
        loading={resetting}
        onConfirm={reset}
      />
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
