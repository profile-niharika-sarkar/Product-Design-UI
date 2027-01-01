import type { AssistantProvider } from '@/types';
import { mockAssistant } from './mock';

/**
 * The assistant the app talks to. To use a live model, replace this with an implementation that
 * calls a backend of ours. The key must stay there: anything in browser code is public.
 */
export const assistant: AssistantProvider = mockAssistant;
