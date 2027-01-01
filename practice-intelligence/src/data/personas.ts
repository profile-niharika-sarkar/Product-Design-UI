import { seedEvents } from './history';
import type { LearnerState, PersonaId, Preferences } from '@/types';

export interface Persona extends Pick<LearnerState, 'learner' | 'baseline'> {
  summary: string;
  proactiveHints: boolean;
}

export const personas: Record<PersonaId, Persona> = {
  beginner: {
    learner: {
      personaId: 'beginner',
      name: 'Maya Okafor',
      role: 'IT support, moving into DevOps',
      level: 'beginner',
      goal: 'Get a first DevOps role',
      activePathId: 'kubernetes',
    },
    summary: 'Understands the lessons, but freezes at an empty terminal. Gets offered help early.',
    proactiveHints: true,
    baseline: { kubernetes: 38, docker: 45, linux: 50, networking: 31, cloud: 36, cicd: 33 },
  },
  intermediate: {
    learner: {
      personaId: 'intermediate',
      name: 'Daniel Reyes',
      role: 'Cloud engineer, joining the on-call rota',
      level: 'intermediate',
      goal: 'Handle production failures alone',
      activePathId: 'troubleshooting',
    },
    summary: 'Comfortable on the command line. Wants realistic faults and no interruptions.',
    proactiveHints: false,
    baseline: { kubernetes: 66, docker: 74, linux: 78, networking: 52, cloud: 70, cicd: 61 },
  },
};

export const personaIds = Object.keys(personas) as PersonaId[];

export const defaultPreferences = (id: PersonaId): Preferences => ({
  terminalFontSize: 'medium',
  proactiveHints: personas[id].proactiveHints,
  reduceMotion: false,
  sidebarCollapsed: false,
});

/** History is dated from the moment a learner is first opened, then ages like anyone's would. */
export const startingState = (id: PersonaId, now = new Date()): LearnerState => ({
  learner: personas[id].learner,
  baseline: personas[id].baseline,
  events: seedEvents(id, now),
  activeSession: null,
  conversation: [],
  preferences: defaultPreferences(id),
});
