import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Node environment: jsdom's localStorage is shadowed by Node 26's own Web Storage global.
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    // No test exists yet (parser tests arrive in Task 2): keep `npm test` green until then.
    passWithNoTests: true,
  },
});
