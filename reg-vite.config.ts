import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  publicDir: 'public',
  build: { outDir: 'reg-dist', emptyOutDir: true, rollupOptions: { input: 'reg-index.html' } },
});
