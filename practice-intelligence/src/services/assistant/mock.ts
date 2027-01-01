import type { AssistantProvider } from '@/types';

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

/** Behaves like a live model as far as the interface can tell: it takes time, streams, and can fail. */
export const mockAssistant: AssistantProvider = {
  async *respond(request, signal) {
    // A live model is out of reach without a connection, so the mock is too.
    if (!navigator.onLine) throw new Error('Offline');
    const [{ answer }] = await Promise.all([import('./answers'), pause(450, signal)]);
    for (const piece of answer(request).match(/\s*\S+(\s+\S+){0,2}/g) ?? []) {
      yield piece;
      await pause(40, signal);
    }
  },
};
