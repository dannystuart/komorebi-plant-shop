import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
// The public page can preload its lighting data and share a small preview.
// The downloadable build still embeds every resource in one offline file.
const site = 'https://komorebi-plant-shop.vercel.app/'
const title = 'Komorebi · A miniature 3D plant shop'
const description = 'Shake the cherry tree, shape a pot upstairs and watch the lanterns come on at dusk.'
const alt = 'A tiny two-storey plant shop beside a pink cherry tree, with Sumi waiting outside.'
const share: Plugin = {
  name: 'komorebi-web',
  transformIndexHtml(_, { bundle }) {
    const lighting = Object.keys(bundle ?? {}).filter((file) => file.endsWith('.gz'))
    return [
      ...lighting.map((file) => ({
        tag: 'link',
        attrs: { rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href: '/' + file },
      })),
      { tag: 'link', attrs: { rel: 'canonical', href: site } },
      ...Object.entries({
        'og:type': 'website',
        'og:site_name': 'Komorebi',
        'og:url': site,
        'og:title': title,
        'og:description': description,
        'og:image': site + 'komorebi.jpg',
        'og:image:type': 'image/jpeg',
        'og:image:width': '1200',
        'og:image:height': '630',
        'og:image:alt': alt,
      }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
      ...Object.entries({
        'twitter:card': 'summary_large_image',
        'twitter:title': title,
        'twitter:description': description,
        'twitter:image': site + 'komorebi.jpg',
        'twitter:image:alt': alt,
      }).map(([name, content]) => ({ tag: 'meta', attrs: { name, content } })),
    ]
  },
}
export default defineConfig(({ mode }) => ({
  base: mode === 'web' ? '/' : './',
  publicDir: mode === 'web' ? 'web' : false,
  plugins: [
    react(),
    tailwind(),
    {
      name: 'embed-credits',
      transformIndexHtml() {
        return [
          {
            tag: 'script',
            attrs: { id: 'credits', type: 'text/plain' },
            children: readFileSync('THIRD-PARTY-NOTICES.txt', 'utf8'),
            injectTo: 'body',
          },
        ]
      },
    },
    mode === 'web' ? share : viteSingleFile({ removeViteModuleLoader: true }),
  ],
  build: {
    outDir: mode === 'web' ? 'web-dist' : 'dist',
    target: 'es2022',
    cssCodeSplit: false,
    reportCompressedSize: false,
  },
  server: { port: 5267, host: '127.0.0.1' },
}))
