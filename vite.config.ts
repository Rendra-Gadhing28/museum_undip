import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    ...(process.env.ANALYZE === '1'
      ? [
          visualizer({
            filename: 'docs/bundle-stats.html',
            gzipSize: true,
            brotliSize: true,
            template: 'treemap',
          }),
          visualizer({
            filename: 'docs/bundle-stats.json',
            gzipSize: true,
            template: 'raw-data',
          }),
        ]
      : []),
  ],
  build: {
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-three-core',
              test: /three\.core/,
              priority: 40,
            },
            {
              name: 'vendor-three',
              test: /three\.module/,
              priority: 35,
            },
            {
              name: 'vendor-three-addons',
              test: /node_modules[\\/](three[\\/]examples|three-stdlib)/,
              priority: 30,
            },
            {
              name: 'vendor-troika',
              test: /node_modules[\\/](troika-|webgl-sdf-generator|bidi-js)/,
              priority: 25,
            },
            {
              name: 'vendor-drei',
              test: /node_modules[\\/]@react-three[\\/]drei/,
              priority: 20,
            },
            {
              name: 'vendor-r3f',
              test: /@react-three[\\/]fiber/,
              priority: 35,
            },
            {
              name: 'vendor-sentry',
              test: /node_modules[\\/]@sentry[\\/]/,
              priority: 30,
            },
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
