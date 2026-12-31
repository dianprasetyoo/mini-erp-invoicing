import { defineConfig } from 'eslint/config';
import globals from 'globals';

import base from './base.js';

export default defineConfig(base, {
  languageOptions: {
    globals: globals.node,
  },
  rules: {
    // `import type` strips classes Nest needs at runtime for DI (emitDecoratorMetadata)
    '@typescript-eslint/consistent-type-imports': 'off',
  },
});
