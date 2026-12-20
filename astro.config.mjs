// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE } from './src/config/site.js';
import { slugYap } from './src/lib/metin.js';
import { dizineAcik } from './src/lib/tazelik.js';

// Yaklaşan ya da son günlerde kesintisi olan mahalle sayfaları. Diğer mahalle sayfaları
// "noindex" alır (zayıf içerik sayılmasın diye); site haritasına da konmaz.
const kesintiler = JSON.parse(readFileSync(new URL('./data/kesintiler.json', import.meta.url), 'utf8'));
const simdi = JSON.parse(readFileSync(new URL('./data/durum.json', import.meta.url), 'utf8')).guncelleme;
const doluMahalleler = new Set(
  kesintiler.filter((k) => dizineAcik([k], simdi)).flatMap((k) => k.mahalleler.map((m) => `/${slugYap(k.il)}/${slugYap(k.ilce)}/${slugYap(m)}/`)),
);

export default defineConfig({
  site: SITE.url,
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (sayfa) => {
        const yol = new URL(sayfa).pathname;
        if (yol.includes('/404')) return false;
        const parca = yol.split('/').filter(Boolean);
        return parca.length !== 3 || doluMahalleler.has(yol);
      },
    }),
  ],
  build: { format: 'directory', inlineStylesheets: 'always' },
});
