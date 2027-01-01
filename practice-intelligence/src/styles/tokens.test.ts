import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '@/utils/contrast';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const colors = Object.fromEntries([...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]!]));
const surfaces = ['canvas', 'sidebar', 'card', 'raised'];
const words = ['ink', 'muted', 'accent-text', 'info-text', 'success-text', 'warning-text', 'danger-text'];

describe('colour tokens meet WCAG AA', () => {
  it.each(words.flatMap((text) => surfaces.map((surface) => [text, surface])))('%s on %s', (text, surface) => {
    expect(contrast(colors[text!]!, colors[surface!]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['accent', 'info', 'success', 'warning', 'danger'].flatMap((tone) => ['canvas', 'sidebar', 'card'].map((s) => [tone, s])))(
    '%s text on its own tint over %s',
    (tone, surface) => {
      const tint = { color: colors[tone!]!, alpha: 0.12 };
      expect(contrast(colors[`${tone}-text`]!, colors[surface!]!, tint)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['accent', 'danger'])('text on a %s button, normal and hover', (tone) => {
    expect(contrast(colors[`${tone}-ink`]!, colors[tone]!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors[`${tone}-ink`]!, colors[`${tone}-hover`]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['canvas', 'sidebar', 'card', 'raised'])('control edges are visible on %s (3:1)', (surface) => {
    expect(contrast(colors.control!, colors[surface]!)).toBeGreaterThanOrEqual(3);
  });
});
