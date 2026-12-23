import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// Embed the supplied artwork so the same square viewport works in browser tabs
// and notifications, where SVG images cannot load external resources.
function brandIcon() {
  const fileName = 'drinqkart.svg'
  function render() {
    const png = readFileSync(new URL('./public/logo-clean.png', import.meta.url), 'base64')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="316 50 960 960">
      <clipPath id="shield">
        <path transform="translate(12 8) scale(.985)" d="M796 65 Q660 200 434 210 V540 C434 730 560 887 796 995 C1032 887 1157 730 1157 540 V210 Q932 200 796 65Z"/>
      </clipPath>
      <image width="1543" height="1019" clip-path="url(#shield)" href="data:image/png;base64,${png}"/>
    </svg>`
  }
  return {
    name: 'brand-icon',
    configureServer(server) {
      server.middlewares.use('/' + fileName, (_, res) => {
        res.setHeader('Content-Type', 'image/svg+xml')
        res.end(render())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: render() })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), brandIcon()],
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  server: {
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
