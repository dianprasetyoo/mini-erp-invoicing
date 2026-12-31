import { defineConfig } from 'eslint/config';
import globals from 'globals';

import base from './base.js';

export default defineConfig(
  base,
  {
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // `import type` strips classes Nest needs at runtime for DI (emitDecoratorMetadata)
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
  {
    // seed scripts run in a terminal, printing what they did is the point
    files: ['**/prisma/seed.ts'],
    rules: { 'no-console': 'off' },
  },
);
