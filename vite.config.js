import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // Ensures all JavaScript and CSS asset links are relative
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
