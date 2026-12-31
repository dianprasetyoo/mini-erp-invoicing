import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// esbuild can't emit decorator metadata, and Nest's DI depends on it
export default defineConfig({
  plugins: [swc.vite()],
  test: {
    include: ['src/**/*.spec.ts'],
    setupFiles: ['reflect-metadata'],
  },
});
