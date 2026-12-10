import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/rede-labirinto/',
  plugins: [react(), tailwindcss()],
  build: {
    // Nada de asset embutido como data: URI: o Vite embute arquivos
    // pequenos (ex.: o subconjunto cirílico da fonte) como data: no CSS, e
    // isso viola a CSP (`font-src 'self'`) e suja o console (A39).
    // Tudo sai como arquivo em dist/assets/.
    assetsInlineLimit: 0,
  },
});
