import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import hosting from './vercel.json' with { type: 'json' };

// The preview sends the same headers as the live site, so a browser test catches anything they block.
const headers = Object.fromEntries(
  hosting.headers.filter(({ source }) => source === '/(.*)').flatMap((rule) => rule.headers.map(({ key, value }) => [key, value])),
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': '/src' } },
  preview: { headers },
  test: { include: ['src/**/*.test.ts'] },
});
