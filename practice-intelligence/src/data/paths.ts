import type { LearningPath } from '@/types';
import { containersPath } from './containersPath';
import { kubernetesPath } from './kubernetesPath';
import { troubleshootingPath } from './troubleshootingPath';

export const paths = [kubernetesPath, troubleshootingPath, containersPath];
export const findPath = (id: string | null) => paths.find((path) => path.id === id);

export const lessonsIn = (path: LearningPath) => path.modules.flatMap((module) => module.lessons.map((lesson) => ({ path, module, lesson })));
export const allLessons = paths.flatMap(lessonsIn);
export const findLesson = (id: string | undefined) => allLessons.find(({ lesson }) => lesson.id === id);
export const lessonPath = (moduleId: string, lessonId: string) => `/learning/${moduleId}/${lessonId}`;
