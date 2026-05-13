import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    environmentOptions: {
      jsdom: {
        resources: 'usable',
      },
    },
    setupFiles: [],
  },
  define: {
    'globalThis.IS_REACT_ACT_ENVIRONMENT': true,
  },
});
