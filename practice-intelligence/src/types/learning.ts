export type SkillId = 'kubernetes' | 'docker' | 'linux' | 'networking' | 'cloud' | 'cicd';

export type Level = 'beginner' | 'intermediate' | 'advanced';

export interface Skill {
  id: SkillId;
  name: string;
  /** The individually assessed parts of a skill. Knowledge gaps are reported at this level. */
  concepts: Concept[];
}

export interface Concept {
  id: string;
  skillId: SkillId;
  name: string;
  /** Shown by "Explain concept". Reading it never affects the score. */
  explanation: string;
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  level: Level;
  modules: Module[];
}

export interface Module {
  id: string;
  title: string;
  description: string;
  objectives: string[];
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  body: LessonBlock[];
  conceptIds: string[];
  /** The lesson-to-practice bridge: offered as soon as the lesson is completed. */
  practiceChallengeId?: string;
}

export type LessonBlock =
  | { kind: 'text'; text: string }
  | { kind: 'code'; language: 'yaml' | 'bash'; code: string }
  | { kind: 'callout'; text: string };

export type PersonaId = 'beginner' | 'intermediate';

export interface Learner {
  personaId: PersonaId;
  name: string;
  role: string;
  level: Level;
  goal: string;
  activePathId: string;
}
