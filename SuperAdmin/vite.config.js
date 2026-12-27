import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function resolveDevProxyTarget(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  const raw = process.env.API || env.API || process.env.VITE_API_BASE_URL || env.VITE_API_BASE_URL || 'http://localhost:8080';
  return String(raw).trim().replace(/\/api\/v1\/?$/i, '').replace(/\/+$/, '') || 'http://localhost:8080';
}

export default defineConfig(({ mode }) => {
  const proxyTarget = resolveDevProxyTarget(mode);

  return {
    plugins: [react()],
    server: {
      port: 5174,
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
      },
    },
  };
});
