import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The backend's CORS policy only allows http://localhost:5173, so pin the port.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, host: 'localhost' },
  preview: { port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          map: ['leaflet', 'react-leaflet'],
          three: ['three'],
          data: ['@tanstack/react-query', 'axios'],
        },
      },
    },
  },
});
