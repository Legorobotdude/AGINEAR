import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_PORT = 4041;

export default defineConfig({
  plugins: [react()],
  root: 'src/client',
  build: {
    outDir: '../../dist/client',
    emptyOutDir: true,
  },
  server: {
    port: 4040,
    proxy: {
      '/api': {
        target: `http://localhost:${API_PORT}`,
        changeOrigin: true,
      },
      // Proxy app WebSocket connections to the Express backend.
      // Vite HMR uses its own path so this won't conflict.
      '/ws': {
        target: `ws://localhost:${API_PORT}`,
        ws: true,
      },
    },
  },
});
