import { resolve } from 'node:path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import packageJson from './package.json'

function contentSecurityPolicy(): Plugin {
  return {
    name: 'devpocket-csp',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const isDev = Boolean(context.server)
        const policy = isDev
          ? [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              "worker-src 'self' blob:",
              "connect-src 'self' ws: http://localhost:*",
              "object-src 'none'",
              "base-uri 'none'",
              "form-action 'none'"
            ].join('; ')
          : [
              "default-src 'self'",
              "script-src 'self'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              "worker-src 'self' blob:",
              "connect-src 'self'",
              "media-src 'none'",
              "object-src 'none'",
              "base-uri 'none'",
              "form-action 'none'",
              "frame-ancestors 'none'"
            ].join('; ')

        return html.replace('__DEVPOCKET_CSP__', policy)
      }
    }
  }
}

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      sourcemap: false,
      minify: true
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      sourcemap: false,
      minify: true
    }
  },
  renderer: {
    root: resolve('src/renderer'),
    publicDir: resolve('public'),
    resolve: {
      alias: {
        '@': resolve('src/renderer'),
        '@shared': resolve('src/shared')
      }
    },
    plugins: [react(), tailwindcss(), contentSecurityPolicy()],
    define: {
      __APP_VERSION__: JSON.stringify(packageJson.version)
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        input: resolve('src/renderer/index.html')
      }
    }
  }
})
