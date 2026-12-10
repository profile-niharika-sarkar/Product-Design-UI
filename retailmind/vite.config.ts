/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath, URL } from 'node:url';

/**
 * Two builds:
 *  - default: the deployable app (code-split chunks, path routing) in dist/
 *  - `--mode html`: one self-contained HTML file of the demo workspace in
 *    dist-html/, with every script, style and font inlined and hash routing,
 *    so it opens straight from disk with no server.
 */
export default defineConfig(({ mode }) => {
  const standalone = mode === 'html';
  return {
    plugins: [react(), tailwindcss(), ...(standalone ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    define: standalone
      ? {
          'import.meta.env.VITE_ROUTER': JSON.stringify('hash'),
          // The standalone file is always the demo workspace.
          'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(''),
          'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(''),
        }
      : undefined,
    build: standalone
      ? { outDir: 'dist-html', assetsInlineLimit: Number.MAX_SAFE_INTEGER, cssCodeSplit: false, chunkSizeWarningLimit: 5000 }
      : {
          rollupOptions: {
            output: {
              manualChunks(id: string) {
                if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'charts';
                if (id.includes('node_modules/@supabase')) return 'supabase';
                if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react';
                if (id.includes('node_modules/framer-motion') || id.includes('node_modules/motion-')) return 'motion';
                return undefined;
              },
            },
          },
        },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  };
});
