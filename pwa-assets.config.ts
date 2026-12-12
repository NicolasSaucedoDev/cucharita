import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates PNG icons from the SVG sources. Run: npx pwa-assets-generator
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0,
      resizeOptions: { background: '#B93A12' },
    },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#B93A12' } },
  },
  images: ['public/icon-source.svg'],
})
