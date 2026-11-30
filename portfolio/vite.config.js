import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        site: resolve(import.meta.dirname, 'index.html'),
        editor: resolve(import.meta.dirname, 'edit/index.html'),
      },
    },
  },
});
