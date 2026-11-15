import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    exclude: ['shared/algorithms/tests/parity.test.ts', 'node_modules', 'dist'],
  },
  resolve: {
    alias: {
      '@campusconnect/shared/algorithms': path.resolve(__dirname, 'shared/src/algorithms/index.ts'),
      '@campusconnect/shared/config': path.resolve(__dirname, 'shared/src/config/index.ts'),
      '@campusconnect/shared/types': path.resolve(__dirname, 'shared/src/types/index.ts'),
      '@campusconnect/shared': path.resolve(__dirname, 'shared/src/index.ts'),
    },
  },
});
