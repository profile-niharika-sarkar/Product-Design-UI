/** Whether movement should be left out, by the learner's setting here or on their device. */
export const isStill = () => document.documentElement.hasAttribute('data-reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
