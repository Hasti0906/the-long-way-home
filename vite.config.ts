import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative base ensures assets work identically on localhost, GitHub Pages (/my-cv/), and Itch.io
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
});
