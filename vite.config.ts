import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const UNREFERENCED_IN_PRODUCTION = [
  'models/claugo/original/Qanta_Hapur.glb',
  'models/claugo/original/Qanta_Claugo.glb',
  'textures/claugo/original/qanta_diffuse.png',
  'textures/claugo/original/qanta_metalness.png',
  'textures/claugo/original/qanta_normal.png',
  'textures/claugo/original/qanta_roughness.png',
]

function omitUnreferencedOriginals(): Plugin {
  return {
    name: 'omit-unreferenced-originals',
    apply: 'build',
    closeBundle() {
      const dist = path.resolve('dist')
      for (const relative of UNREFERENCED_IN_PRODUCTION) {
        fs.rmSync(path.join(dist, relative), { force: true })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), omitUnreferencedOriginals()],
  server: {
    port: 5173,
  },
  build: {
    target: 'es2023',
    // The page is the viewer. three.js is the bundle.
    chunkSizeWarningLimit: 1300,
  },
})
