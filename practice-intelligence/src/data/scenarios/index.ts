import type { Scenario } from '@/types';
import { crashLoop } from './crashLoop';
import { releaseNeverLive } from './releaseNeverLive';
import { scaleForTheSale } from './scaleForTheSale';

/** One for every challenge marked `playable`. A test checks that they match. */
export const scenarios: Scenario[] = [releaseNeverLive, crashLoop, scaleForTheSale];
export const findScenario = (id: string | undefined) => scenarios.find((scenario) => scenario.id === id);
