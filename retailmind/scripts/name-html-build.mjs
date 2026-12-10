// Finishes the single-file build: inlines the favicon, names the file
// retailmind.html and removes the leftover public assets.
import { readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
const from = 'dist-html/index.html';
const to = 'dist-html/retailmind.html';
const icon = `data:image/svg+xml;base64,${readFileSync('public/favicon.svg').toString('base64')}`;
writeFileSync(from, readFileSync(from, 'utf8').replace(/href="\.?\/favicon\.svg"/, `href="${icon}"`));
renameSync(from, to);
rmSync('dist-html/favicon.svg', { force: true });
console.log(`${to}: ${(statSync(to).size / 1024 / 1024).toFixed(2)} MB, self-contained (open it directly in a browser).`);
