import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
      provider: 'v8',
      reportOnFailure: true,
      reporter: ['text-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/vite-env.d.ts', '**/*.test.*', '**/__tests__/**'],
      // Elevação onda 7 (16/12/2026): thresholds ratchet no piso medido
      // (statements/branches/functions/lines); meta >=90/85/90/90.
      thresholds: { statements: 85, branches: 83, functions: 89, lines: 90 },
    },
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    // Testes de componente com Dexie/jsdom levam ~2 s cada; o padrão de 5 s
    // do Vitest é curto sob carga do CI e já causou flakiness local.
    testTimeout: 15000,
    hookTimeout: 15000,
  },
});
