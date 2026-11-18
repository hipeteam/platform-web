import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    pool: 'forks',
    // Anti-lag guardrail (DO NOT remove — Master Plan §4.4 & AGENTS.md §6):
    // Caps forked `node.exe` workers so local 12-thread / 16 GB RAM workstations
    // do not spawn 11+ heavy Vite/MUI/Three worker processes simultaneously.
    maxWorkers: 4,
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
      '@components': resolve(import.meta.dirname, 'src/components'),
      '@pages': resolve(import.meta.dirname, 'src/pages'),
      '@hooks': resolve(import.meta.dirname, 'src/hooks'),
      '@stores': resolve(import.meta.dirname, 'src/stores'),
      '@types': resolve(import.meta.dirname, 'src/types'),
      '@utils': resolve(import.meta.dirname, 'src/utils'),
      '@services': resolve(import.meta.dirname, 'src/services'),
    },
  },
});
