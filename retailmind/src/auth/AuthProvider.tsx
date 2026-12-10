import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { can, type Permission } from '@/domain/permissions.ts';
import type { Profile } from '@/domain/types.ts';
import { useRepository } from '@/data/RepositoryContext.tsx';
import type { SignInInput } from '@/data/repository.ts';

interface AuthValue {
  profile: Profile | null;
  status: 'loading' | 'ready';
  signIn: (input: SignInInput) => Promise<Profile>;
  signOut: () => Promise<void>;
  can: (p: Permission) => boolean;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const repo = useRepository();
  const qc = useQueryClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');

  const refresh = useCallback(async () => {
    try {
      setProfile(await repo.getSession());
    } finally {
      setStatus('ready');
    }
  }, [repo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<AuthValue>(
    () => ({
      profile,
      status,
      refresh,
      can: (p) => can(profile?.role, p),
      signIn: async (input) => {
        const p = await repo.signIn(input);
        qc.clear();
        setProfile(p);
        return p;
      },
      signOut: async () => {
        await repo.signOut();
        qc.clear();
        setProfile(null);
      },
    }),
    [profile, status, repo, qc, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
