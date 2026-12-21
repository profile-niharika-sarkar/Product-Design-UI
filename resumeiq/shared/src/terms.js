// Skill/keyword matching shared by ATS scoring, relevance ranking and the
// fabrication guard. Deterministic on purpose: same input, same answer, no tokens.

const ALIASES = [
  ['javascript', 'js'], ['typescript', 'ts'], ['node.js', 'nodejs', 'node'], ['react', 'react.js', 'reactjs'],
  ['vue', 'vue.js', 'vuejs'], ['next.js', 'nextjs'], ['postgresql', 'postgres'], ['kubernetes', 'k8s'],
  ['ci/cd', 'cicd', 'continuous integration', 'ci cd'], ['quality assurance', 'qa'], ['user experience', 'ux'],
  ['user interface', 'ui'], ['ui/ux', 'ux/ui', 'ui ux'], ['adobe experience platform', 'aep'],
  ['adobe analytics', 'omniture'], ['customer journey analytics', 'cja'], ['adobe journey optimizer', 'ajo'],
  ['google analytics', 'ga4', 'google analytics 4'], ['google tag manager', 'gtm'],
  ['amazon web services', 'aws'], ['google cloud platform', 'gcp', 'google cloud'], ['machine learning', 'ml'],
  ['artificial intelligence', 'ai'], ['rest api', 'restful api', 'rest apis', 'restful apis', 'restful'],
  ['user acceptance testing', 'uat'], ['search engine optimization', 'seo', 'search engine optimisation'],
  ['key performance indicators', 'kpis', 'kpi'], ['selenium', 'selenium webdriver'], ['html', 'html5'], ['css', 'css3'],
  ['customer relationship management', 'crm'], ['c#', 'csharp', 'c sharp'], ['.net', 'dotnet'],
  ['test driven development', 'tdd', 'test-driven development'], ['behaviour driven development', 'bdd', 'behavior-driven development'],
];
const ALIAS_MAP = new Map();
for (const group of ALIASES) for (const a of group) ALIAS_MAP.set(normalizeTerm(a), group.map(normalizeTerm));

const STOP = new Set(('a an and or the of to in for with on at by from as is are be been was were will would should can could must may ' +
  'have has had having this that these those you your our we us their they it its who which what when where how all any each ' +
  'other such than then into over under across within through using use used work working role team teams ability able strong ' +
  'excellent good great proven experience experienced years year knowledge understanding skills skill including include etc ' +
  'plus preferred required requirement requirements similar related relevant ensure support new well both more most not').split(' '));

// Keeps the characters that distinguish skills: C++, C#, .NET, Node.js, CI/CD.
export function normalizeTerm(s) {
  return String(s).toLowerCase().normalize('NFKC').replace(/[‐-―]/g, '-').replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}+#./&'-]+/gu, ' ').replace(/(^|\s)[/&'-]+|[./&'-]+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
}

export function stem(w) {
  if (w.length <= 4 || /[^a-z]/.test(w)) return w;
  return w.replace(/(isation|ization)$/, 'iz').replace(/(ising|izing|ised|ized|ise|ize)$/, 'iz')
    .replace(/(ations|ation|ating|ated|ates|ate)$/, 'at')
    .replace(/ies$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1')
    .replace(/(ing|ed)$/, (m, _s, i) => (i >= 3 ? '' : m)).replace(/(.)\1$/, '$1').replace(/e$/, '');
}

export const contentWords = (text) =>
  normalizeTerm(text).split(/[\s/&-]+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem);

/** Pre-processes lines once so many terms can be tested cheaply. */
export function indexLines(lines) {
  return lines.map((text) => {
    const norm = ` ${normalizeTerm(text)} `;
    return { text, norm, loose: norm.replace(/[/&-]+/g, ' '), stems: new Set(contentWords(text)) };
  });
}

/** Returns the lines of an index that mention the term, an alias of it, or all of its significant words. */
export function findTerm(term, index) {
  const norm = normalizeTerm(term);
  if (!norm) return [];
  const forms = ALIAS_MAP.get(norm) ?? [norm];
  const words = contentWords(term);
  return index.filter((l) => forms.some((f) => l.norm.includes(` ${f} `) || l.loose.includes(` ${f} `))
    || (words.length > 0 && !/[+#]/.test(norm) && words.every((w) => l.stems.has(w)))).map((l) => l.text);
}
export const hasTerm = (term, index) => findTerm(term, index).length > 0;

export function uniqueTerms(list) {
  const seen = new Set();
  return list.filter((t) => {
    const n = normalizeTerm(t);
    const key = (ALIAS_MAP.get(n) ?? [n])[0];
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
