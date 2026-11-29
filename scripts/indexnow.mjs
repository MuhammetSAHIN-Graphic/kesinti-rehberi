// Yayından sonra değişen sayfaları IndexNow ile Bing, Yandex ve diğer katılımcı arama motorlarına bildirir.
// Bildirilenler: ana sayfa, il ve ilçe sayfaları, yaklaşan kesintisi olan mahalle sayfaları.
// Anahtar dosyası public/<ANAHTAR>.txt olarak sitede yayımlanır (sahiplik kanıtı).
import { readFileSync } from 'node:fs';
import { SITE } from '../src/config/site.js';
import { slugYap } from '../src/lib/metin.js';

const ANAHTAR = 'c26c2263901d84139c0c5b69140fcccb';
const host = new URL(SITE.url).host;

const kesintiler = JSON.parse(readFileSync(new URL('../data/kesintiler.json', import.meta.url), 'utf8'));
const durum = JSON.parse(readFileSync(new URL('../data/durum.json', import.meta.url), 'utf8'));
const simdi = durum.guncelleme;

const yollar = new Set(['/']);
for (const k of kesintiler) {
  if ((k.bitis ?? k.baslangic.slice(0, 10) + 'T23:59') < simdi) continue; // bitmiş kesinti
  const il = slugYap(k.il);
  const ilce = slugYap(k.ilce);
  yollar.add(`/${il}/`);
  yollar.add(`/${il}/${ilce}/`);
  for (const m of k.mahalleler) yollar.add(`/${il}/${ilce}/${slugYap(m)}/`);
}
const urller = [...yollar].map((y) => SITE.url + y);

for (let i = 0; i < urller.length; i += 10000) {
  const parca = urller.slice(i, i + 10000);
  const yanit = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: ANAHTAR, keyLocation: `${SITE.url}/${ANAHTAR}.txt`, urlList: parca }),
  });
  console.log(`IndexNow: ${parca.length} adres gönderildi, yanıt ${yanit.status}`);
}
