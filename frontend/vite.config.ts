import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Same-origin proxy so the HttpOnly `token` cookie set by the gateway works in dev.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_API_TARGET || 'http://localhost:8080',
          changeOrigin: true,
          // Proxied calls are same-origin; forwarding the browser's Origin makes the gateway CORS reject them (403).
          // ponytail: loosely typed, @types/node isn't installed so ProxyServer.on doesn't resolve
          configure: (proxy: any) => proxy.on('proxyReq', (req: any) => req.removeHeader('origin')),
        },
      },
    },
  }
})
