import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts'],
  outDir: 'lib',
  format: ['cjs'],
  minify: true,
  sourcemap: true,
  clean: true,
  outExtensions: () => ({ js: '.js' }),
  treeshake: true,
  deps: {
    // Host-provided modules; prettier standalone + markdown plugin get bundled.
    neverBundle: ['inkdrop', 'event-kit', /^@codemirror\//],
  },
})
