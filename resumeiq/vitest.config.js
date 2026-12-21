import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { testTimeout: 20000, hookTimeout: 60000, include: ['shared/test/**/*.test.js', 'worker/test/**/*.test.js'] } });
