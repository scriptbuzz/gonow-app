import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        // Map a generic AI key into `process.env.API_KEY` at build time.
        // Set `API_KEY` in your `.env.local` (or another env) when running locally.
        'process.env.API_KEY': JSON.stringify(env.API_KEY || env.AI_API_KEY || ''),
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
