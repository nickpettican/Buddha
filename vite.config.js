import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths so it serves from any GitHub Pages subpath
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        marks: resolve(__dirname, 'marks.html'),
        deeds: resolve(__dirname, 'deeds.html'),
        teachings: resolve(__dirname, 'teachings.html'),
        tripitaka: resolve(__dirname, 'tripitaka.html'),
        travels: resolve(__dirname, 'travels.html'),
        kayas: resolve(__dirname, 'kayas.html'),
      },
    },
  },
});
