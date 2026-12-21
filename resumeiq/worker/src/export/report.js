import { getTemplate } from '@resumeiq/shared';

/** Lays out an ATS analysis with the same blocks the resume renderers understand. */
export function buildReport({ name, target_title, target_company }, ats) {
  const blocks = [
    { type: 'name', text: 'ATS Compatibility Report' },
    { type: 'headline', text: [target_title, target_company].filter(Boolean).join(' at ') },
    { type: 'contact', text: `Resume: ${name}` },
    { type: 'heading', text: 'Estimated Compatibility' },
    { type: 'bar', text: 'Overall', value: ats.overall, label: `${ats.overall}%` },
    ...ats.categories.map((c) => ({ type: 'bar', text: `${c.label} (weight ${c.weight}%)`, value: c.score ?? 0, label: c.score === null ? 'n/a' : `${c.score}%` })),
    { type: 'para', text: ats.disclaimer },
  ];
  const section = (text, items, make) => { if (items.length) blocks.push({ type: 'heading', text }, ...make(items)); };
  const joined = (items) => [{ type: 'para', text: items.join(', ') }];
  const bullets = (items) => items.map((text) => ({ type: 'bullet', text }));
  section('Matching Keywords', ats.matchedKeywords, joined);
  section('Missing Keywords', ats.missingKeywords, joined);
  section('Relevant Skills', ats.relevantSkills, joined);
  section('Potential Gaps', ats.gaps, joined);
  section('Recommendations', ats.suggestions.map((s) => s.text), bullets);
  section('Formatting Checks', ats.warnings, bullets);
  return { template: getTemplate('modern'), blocks: blocks.filter((b) => b.text) };
}
