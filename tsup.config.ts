import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  external: ['axios', 'react-oidc-context', 'react', '@tanstack/react-router', 'oidc-client-ts'],
})
