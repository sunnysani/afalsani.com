import { defineConfig } from 'vite'
import { resolve } from 'path'

/**
 * Bundles the tasks API (src/work/api) into functions/lib/api.js, the one file
 * the Cloud Function in functions/index.js loads. The API shares its rules for
 * statuses, deadlines and links with the /work page, so it is built from the
 * same sources rather than kept as a second copy. Runs before every deploy
 * (see firebase.json) and before the API tests.
 */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: resolve(__dirname, 'src/work/api/handler.ts'),
    outDir: 'functions/lib',
    emptyOutDir: true,
    target: 'node22',
    minify: false,
    rollupOptions: {
      output: { format: 'es', entryFileNames: 'api.js' },
    },
  },
  // Everything is bundled in; the function itself needs no packages of its own.
  ssr: { noExternal: true },
})
