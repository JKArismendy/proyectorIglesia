import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'

// La política de seguridad solo se aplica al compilar: en desarrollo,
// la recarga en caliente de Vite necesita scripts en línea.
const politicaDeSeguridad: Plugin = {
  name: 'politica-de-seguridad',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' medios:; media-src medios:"
      },
      injectTo: 'head-prepend'
    }
  ]
}

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    plugins: [react(), politicaDeSeguridad]
  }
})
