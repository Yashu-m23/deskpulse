import { defineConfig } from 'vitest/config';

import baseConfig from './vitest.config';

export default defineConfig({
  ...baseConfig,
  test: {
    ...(baseConfig as { test?: Record<string, unknown> }).test,
    include: ['src/**/*.integration.test.{ts,tsx}', 'tests/**/*.integration.test.{ts,tsx}'],
    passWithNoTests: true,
  },
});
