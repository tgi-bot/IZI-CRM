import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteI18nLoader } from './plugins/vite-i18n-loader';

export default defineConfig({
  plugins: [viteI18nLoader(), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      '@graphql/generated': path.resolve(__dirname, './src/generated'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  preview: {
    port: Number(process.env.PORT) || 3000,
    host: '0.0.0.0',
    // Allow Heroku health checks and our real domains.
    // - Heroku deploy step checks the *.herokuapp.com URL
    // - Production/staging uses *.izi.is
    allowedHosts: ['.herokuapp.com', '.izi.is'],
    strictPort: false,
  },
});
