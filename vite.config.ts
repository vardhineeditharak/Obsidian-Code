import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      { find: '@', replacement: path.resolve(process.cwd(), './src') },
      { find: 'monaco-editor/esm/vs/editor/editor.api.js', replacement: 'monaco-editor' },
      { find: /^react$/, replacement: path.resolve(process.cwd(), './node_modules/react') },
      { find: /^react-dom$/, replacement: path.resolve(process.cwd(), './node_modules/react-dom') },
    ],
  },
  ssr: {
    noExternal: ['agent-swarm-effect'],
  },
  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('monaco-editor')) {
            return 'monaco-vendor';
          }
        },
      },
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:5000',
        ws: true,
      },
    },
  },
});
