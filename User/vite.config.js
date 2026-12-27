import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = dirname(fileURLToPath(import.meta.url));

function resolveDevProxyTarget(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  const raw = process.env.API || env.API || process.env.VITE_API_BASE_URL || env.VITE_API_BASE_URL || 'http://localhost:8080';
  return String(raw).trim().replace(/\/api\/v1\/?$/i, '').replace(/\/+$/, '') || 'http://localhost:8080';
}

export default defineConfig(({ mode }) => {
  const proxyTarget = resolveDevProxyTarget(mode);

  return {
    plugins: [react()],
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          404: resolve(__dirname, '404.html'),
        },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/health': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/sitemap.xml': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/seo': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
