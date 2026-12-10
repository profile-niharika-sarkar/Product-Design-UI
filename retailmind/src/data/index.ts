import type { Repository } from './repository.ts';

/**
 * Picks the data adapter at boot. Supabase when both env vars are set,
 * otherwise the self-contained demo workspace. Loaded lazily so the demo
 * build never downloads the Supabase client, and vice versa.
 */
export async function loadRepository(): Promise<Repository> {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (url && key) {
    const [{ createClient }, { SupabaseRepository }] = await Promise.all([
      import('@supabase/supabase-js'),
      import('./supabaseRepository.ts'),
    ]);
    return new SupabaseRepository(createClient(url, key));
  }
  const { LocalRepository } = await import('./localRepository.ts');
  const latency = Number(import.meta.env.VITE_DEMO_LATENCY_MS ?? 0);
  return new LocalRepository(localStorage, () => new Date(), Number.isFinite(latency) ? latency : 0);
}
