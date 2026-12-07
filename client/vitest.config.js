import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      all: true,
      skipFull: false,
      exclude: [
        'node_modules/',
        'src/setupTests.js',
        '**/*.config.js',
        '**/dist/**',
        '**/coverage/**',
        'src/main.jsx',
      ],
    },
  },
});
