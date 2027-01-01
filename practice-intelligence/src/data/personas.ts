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
    baseline: { kubernetes: 42, docker: 48, linux: 55, networking: 31, cloud: 36, cicd: 28 },
  },
  intermediate: {
    learner: {
      personaId: 'intermediate',
      name: 'Daniel Reyes',
      role: 'Cloud engineer, joining the on-call rota',
      level: 'intermediate',
      goal: 'Handle production failures alone',
      activePathId: 'kubernetes',
    },
    summary: 'Comfortable on the command line. Wants realistic faults and no interruptions.',
    proactiveHints: false,
    baseline: { kubernetes: 68, docker: 74, linux: 78, networking: 52, cloud: 70, cicd: 61 },
  },
};

export const personaIds = Object.keys(personas) as PersonaId[];

export const defaultPreferences = (id: PersonaId): Preferences => ({
  terminalFontSize: 'medium',
  proactiveHints: personas[id].proactiveHints,
  reduceMotion: false,
  sidebarCollapsed: false,
});

export const startingState = (id: PersonaId): LearnerState => ({
  learner: personas[id].learner,
  baseline: personas[id].baseline,
  events: [],
  activeSession: null,
  preferences: defaultPreferences(id),
});
