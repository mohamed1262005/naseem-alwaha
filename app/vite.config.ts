import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath, URL } from 'node:url';

// Single-file build: one index.html with the JS and CSS inlined, so the app can be
// dropped on any static host (GitHub Pages, a folder, a Capacitor www dir).
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { outDir: 'dist', sourcemap: false, assetsInlineLimit: 100000000, cssCodeSplit: false },
});
