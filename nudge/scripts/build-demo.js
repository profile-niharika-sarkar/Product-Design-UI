// Builds demo/index.html: a single-file, backend-free version of Nudge.
// It inlines the real command brain (src/when.js, src/commands.js) plus the in-memory store (src/memstore.js),
// so the demo runs the same code as the WhatsApp server. Run: npm run build:demo
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const mods = ['when', 'memstore', 'commands'];

const core = [
  'const NudgeCore = (() => {',
  '  const process = { env: {} };',
  '  const mods = {};',
  "  const require = (n) => mods[n.replace(/^.*\\//, '')];",
  ...mods.map((m) => {
    const src = fs.readFileSync(path.join(root, 'src', m + '.js'), 'utf8');
    if (/<\/script/i.test(src)) throw new Error(`${m}.js contains </script>`);
    return `  { const module = { exports: {} };\n${src}\n  mods['${m}'] = module.exports; }`;
  }),
  '  return Object.assign({}, ...Object.values(mods));',
  '})();',
].join('\n');

const tpl = fs.readFileSync(path.join(root, 'demo', 'template.html'), 'utf8');
if (!tpl.includes('/*@@NUDGE_CORE@@*/')) throw new Error('template is missing the /*@@NUDGE_CORE@@*/ marker');
const out = tpl.replace('/*@@NUDGE_CORE@@*/', () => core);
fs.writeFileSync(path.join(root, 'demo', 'index.html'), out);
console.log(`demo/index.html written (${(out.length / 1024).toFixed(1)} KB)`);
