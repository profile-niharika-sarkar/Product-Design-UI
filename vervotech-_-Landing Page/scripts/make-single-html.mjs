// Inlines the dist-single build (JS + CSS, images already embedded as data URIs)
// into one standalone HTML file: vervotech-landing.html
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist-single';
let html = readFileSync(join(dist, 'index.html'), 'utf8');

const read = (rel) => readFileSync(join(dist, rel.replace(/^\.\//, '')), 'utf8');

// stylesheets -> <style>
html = html.replace(/<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (tag, href) => {
  if (/^https?:/.test(href)) return tag; // keep Google Fonts
  return `<style>\n${read(href)}\n</style>`;
});

// module scripts -> inline (escape any closing script tags inside the bundle)
html = html.replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g, (tag, pre, src, post) => {
  const js = read(src).replace(/<\/script/gi, '<\\/script');
  const attrs = `${pre}${post}`.replace(/\scrossorigin(="[^"]*")?/g, '');
  return `<script${attrs}>\n${js}\n</script>`;
});

// drop any leftover preload hints
html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>\s*/g, '');

const leftovers = readdirSync(join(dist, 'assets')).filter((f) => !/\.(js|css)$/.test(f));
if (leftovers.length) console.warn('Warning: assets not inlined:', leftovers.join(', '));

writeFileSync('vervotech-landing.html', html);
console.log(`vervotech-landing.html written (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB)`);
