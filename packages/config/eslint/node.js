import { defineConfig } from 'eslint/config';
import globals from 'globals';

import base from './base.js';

/** ESLint config for NestJS apps and Node.js packages. */
export default defineConfig(base, {
  languageOptions: {
    globals: { ...globals.node, ...globals.jest },
  },
  rules: {
    // NestJS relies on emitDecoratorMetadata: type-only imports would erase classes used for DI.
    '@typescript-eslint/consistent-type-imports': 'off',
  },
});
