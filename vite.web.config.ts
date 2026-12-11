import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import packageJson from './package.json'

function webDemoHtml(): Plugin {
  return {
    name: 'devpocket-web-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(
          '<meta http-equiv="Content-Security-Policy" content="__DEVPOCKET_CSP__" />',
          ''
        )
      }
    }
  }
}

export default defineConfig({
  root: resolve('src/renderer'),
  publicDir: resolve('public'),
  base: './',
  resolve: {
    alias: {
      '@': resolve('src/renderer'),
      '@shared': resolve('src/shared')
    }
  },
  plugins: [react(), tailwindcss(), webDemoHtml()],
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version)
  },
  build: {
    outDir: resolve('site/app'),
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: resolve('src/renderer/index.html')
    }
  }
})
