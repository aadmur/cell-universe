import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {seo,site} from './src/content/site';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/',
  preview: { port: 4183, strictPort: true, host: '127.0.0.1' },
  server: { watch: { ignored: ['**/release/**', '**/test-results/**', '**/*.log'] } },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'pack-theater-hdr',
      apply: 'build',
      enforce: 'pre',
      load(id) {
        if (!id.endsWith('/interior.hdr?url')) return;
        const reference = this.emitFile({
          type: 'asset', name: 'interior.hdr.gz',
          source: gzipSync(readFileSync(id.slice(0,-4))),
        });
        return 'export default import.meta.ROLLUP_FILE_URL_' + reference;
      },
    },
    {
      name:'chapter-heads',
      apply:'build',
      writeBundle(options){
        const out=options.dir!;
        const shell=readFileSync(join(out,'index.html'),'utf8');
        const image=(process.env.SITE_URL?.replace(/\/$/,'')??'')+'/og-cell.png';
        const escape=(v:string)=>v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
        for(const [slug,{title,description}] of Object.entries(seo)){
          const dir=join(out,slug);
          mkdirSync(dir,{recursive:true});
          const data={'@context':'https://schema.org','@type':'LearningResource',name:title,description,image,
            inLanguage:'zh-CN',isAccessibleForFree:true,educationalLevel:'高中生物学',
            provider:{'@type':'Organization',name:site.brand}};
          const tags=[
            '<title>'+escape(title)+'</title>',
            ...Object.entries({'description':description,'og:title':title,'og:description':description,
              'og:image':image,'og:type':'website','twitter:card':'summary_large_image','twitter:title':title,
              'twitter:description':description,'twitter:image':image}).map(([k,v])=>
              '<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+escape(v)+'" />'),
            '<script type="application/ld+json" id="ld-json">'+JSON.stringify(data)+'</script>'
          ];
          const html=shell.replace(/<title>[\s\S]*?<meta name="twitter:card"[^>]*>/,tags.join('\n')+'<meta name="theme-color" content="#FAF4E8"/>');
          writeFileSync(join(dir,'index.html'),html);
        }
      }
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['tree.svg','tree-192.png','tree-512.png','first-frame.webp'],
      manifest: {
        name: '走进植物细胞 · 宇宙版',
        short_name: '细胞世界树',
        description: '从叶片连续缩放到分子机器的沉浸式植物细胞教学宇宙。',
        lang: 'zh-CN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#FAF4E8',
        theme_color: '#FAF4E8',
        icons: [
          {src:'/tree-192.png',sizes:'192x192',type:'image/png'},
          {src:'/tree-512.png',sizes:'512x512',type:'image/png'},
          { src: '/pwa-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,woff2,webp,png,wasm}'],
        globIgnores: ['prologue/[1-5].webp'],
        runtimeCaching: [{
          urlPattern: /\/assets\/[^/]+\.(?:glb|hdr|gz)$/,
          handler: 'CacheFirst',
          options: {
            cacheName: 'theater-assets',
            expiration: { maxEntries: 6 },
            cacheableResponse: { statuses: [200] },
          },
        }],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
