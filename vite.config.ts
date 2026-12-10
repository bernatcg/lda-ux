import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/lda-ux/',
  server: {
    port: 5190,
  },
  preview: {
    port: 5190,
  },
});
