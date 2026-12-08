// Builds demo/index.html: the modular web app (web/) bundled into one self-contained file that runs fully in the
// browser (local adapter: the real core + in-memory store + seed data). Run: npm run build:demo
//
// A deliberately tiny bundler: it follows relative ES-module imports from web/js/main.js, rewrites `import` into
// lookups and `export` declarations into a returned object, and emits the modules in dependency order. It supports the
// import/export forms this codebase uses and fails loudly on anything else.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

const IMPORT = /^import\s+(?:\{([^}]*)\}|\*\s+as\s+(\w+))\s+from\s+'([^']+)';?[ \t]*$/gm;
const EXPORT_DECL = /^export\s+(async\s+function\*?|function\*?|const|let|class)\s+([\w$]+)/gm;

const modules = new Map(); // abs path → { id, code, deps }
function load(abs) {
  if (modules.has(abs)) return;
  let src = fs.readFileSync(abs, 'utf8');
  if (/<\/script/i.test(src)) throw new Error(`${rel(abs)} contains </script>`);
  const deps = [], header = [];
  src = src.replace(IMPORT, (_, names, ns, spec) => {
    if (!spec.startsWith('.')) throw new Error(`${rel(abs)} imports "${spec}": only relative imports can be bundled`);
    const dep = path.resolve(path.dirname(abs), spec);
    deps.push(dep);
    const id = JSON.stringify(rel(dep));
    if (ns) header.push(`const ${ns} = __m[${id}];`);
    else header.push(`const { ${names.split(',').map((n) => n.trim()).filter(Boolean).map((n) => n.replace(/^(\w+)\s+as\s+(\w+)$/, '$1: $2')).join(', ')} } = __m[${id}];`);
    return '';
  });
  if (/^\s*import\s/m.test(src)) throw new Error(`${rel(abs)} has an import form the bundler does not support`);
  const names = [];
  src = src.replace(EXPORT_DECL, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
  if (/^export\s/m.test(src)) throw new Error(`${rel(abs)} has an export form the bundler does not support`);
  modules.set(abs, { id: rel(abs), deps, code: `${header.join('\n')}\n${src}\nreturn { ${names.join(', ')} };` });
  deps.forEach(load);
}

const entry = path.join(ROOT, 'web', 'js', 'main.js');
load(entry);

// Dependency order (no cycles allowed).
const order = [], state = new Map();
(function visit(abs, trail = []) {
  if (state.get(abs) === 'done') return;
  if (state.get(abs) === 'busy') throw new Error(`Import cycle: ${[...trail, abs].map(rel).join(' → ')}`);
  state.set(abs, 'busy');
  modules.get(abs).deps.forEach((d) => visit(d, [...trail, abs]));
  state.set(abs, 'done');
  order.push(abs);
})(entry);

const js = [
  '"use strict";',
  "globalThis.NUDGE_MODE = 'local';",
  'const __m = {};',
  ...order.map((abs) => { const m = modules.get(abs); return `// ---- ${m.id}\n__m[${JSON.stringify(m.id)}] = (() => {\n${m.code}\n})();`; }),
].join('\n');

let html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'web', 'app.css'), 'utf8');
const swap = (re, by) => { if (!re.test(html)) throw new Error(`web/index.html is missing ${re}`); html = html.replace(re, () => by); };
swap(/<link rel="stylesheet" href="app.css"><!--@@CSS@@-->/, `<style>\n${css}</style>`);
swap(/<script type="module" src="js\/main.js"><\/script><!--@@JS@@-->/, `<script>\n(() => {\n${js}\n})();\n</script>`);
swap(/<title>Nudge<\/title>/, '<title>Nudge demo</title>');

const out = path.join(ROOT, 'demo', 'index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`demo/index.html written: ${order.length} modules, ${(html.length / 1024).toFixed(1)} KB`);
