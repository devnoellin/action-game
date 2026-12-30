import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        minify: {
          compress: {
            dropConsole: true,
            dropDebugger: true,
          },
        },
        manualChunks(id: string): string | undefined {
          if (
            id.includes('vite/preload-helper') ||
            id.includes('node_modules/vue') ||
            id.includes('node_modules/pinia') ||
            id.includes('node_modules/@vue')
          ) {
            return 'vue-vendor';
          }
          if (id.includes('node_modules/lucide-vue-next')) {
            return 'icons-vendor';
          }
          if (id.includes('node_modules/pixi.js') || id.includes('node_modules/@pixi') || id.includes('node_modules/earcut') || id.includes('node_modules/eventemitter3')) {
            return 'pixi-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
