import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue2';

export default defineConfig({
  root: fileURLToPath(new URL('./school-review/client', import.meta.url)),
  plugins: [vue()],
  build: {
    outDir: fileURLToPath(new URL('./.review-build', import.meta.url)),
    emptyOutDir: true
  }
});
