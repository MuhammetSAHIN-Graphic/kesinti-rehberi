// Tüm kaynaklardan kesintileri çeker, eski veriyle birleştirir ve data/ klasörüne yazar.
// Kullanım: npm run veri   (isteğe bağlı: node scripts/veri-cek.mjs uludag meram)
/** Kaynakların il listesi dize ya da { kod, ad } olabilir; durum dosyasına yalnızca adlar yazılır. */
const ilAdlari = (k) => (k.iller ?? []).map((i) => (typeof i === "string" ? i : i.ad));
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { KAYNAKLAR } from './kaynaklar/index.mjs';
import { birlestir, yerleriGuncelle, yerelSimdi } from './birlestir.mjs';

const KLASOR = new URL('../data/', import.meta.url);
const oku = async (ad, varsayilan) => {
  try {
    return JSON.parse(await readFile(new URL(ad, KLASOR), 'utf8'));
  } catch {
    return varsayilan;
  }
};
const yaz = (ad, veri) => writeFile(new URL(ad, KLASOR), JSON.stringify(veri, null, 1) + '\n', 'utf8');

const secili = process.argv.slice(2);
const kaynaklar = secili.length ? KAYNAKLAR.filter((k) => secili.includes(k.kod)) : KAYNAKLAR;

await mkdir(KLASOR, { recursive: true });
const eski = await oku('kesintiler.json', []);
const eskiDurum = await oku('durum.json', { kaynaklar: {} });
// Bazı dağıtım şirketleri GitHub'ın yurt dışındaki sunucularından açılmıyor. Onların listesini Türkiye'deki
// bilgisayar çeker (scripts/yerel-cek.mjs) ve data/yerel.json'a yazar; buradaki deneme başarısızsa o liste kullanılır.
const yerel = await oku('yerel.json', {});
const yeniler = {};
const durum = { guncelleme: yerelSimdi(), kaynaklar: { ...eskiDurum.kaynaklar } };

for (const k of kaynaklar) {
  const bas = Date.now();
  try {
    const liste = await k.cek();
    yeniler[k.kod] = liste;
    durum.kaynaklar[k.kod] = { ad: k.ad, site: k.site, iller: ilAdlari(k), yalnizSuren: k.yalnizSuren, basarili: true, sayi: liste.length, zaman: yerelSimdi(), sonBasari: yerelSimdi() };
    console.log(`✓ ${k.ad}: ${liste.length} kayıt (${((Date.now() - bas) / 1000).toFixed(1)} sn)`);
  } catch (e) {
    const onceki = eskiDurum.kaynaklar[k.kod]?.sonBasari ?? '';
    const y = yerel[k.kod];
    if (y && y.zaman > onceki) {
      yeniler[k.kod] = y.liste;
      durum.kaynaklar[k.kod] = { ad: k.ad, site: k.site, iller: ilAdlari(k), yalnizSuren: k.yalnizSuren, basarili: true, sayi: y.liste.length, zaman: y.zaman, sonBasari: y.zaman, yerel: true };
      console.log(`✓ ${k.ad}: ${y.liste.length} kayıt (bilgisayardan, ${y.zaman})`);
      continue;
    }
    yeniler[k.kod] = null;
    durum.kaynaklar[k.kod] = { ...(eskiDurum.kaynaklar[k.kod] ?? {}), ad: k.ad, site: k.site, iller: ilAdlari(k), yalnizSuren: k.yalnizSuren, basarili: false, hata: String(e.message ?? e).slice(0, 300), zaman: yerelSimdi() };
    console.error(`✗ ${k.ad}: ${e.message ?? e}`);
  }
}

const kayitlar = birlestir(eski, yeniler);
await yaz('kesintiler.json', kayitlar);
await yaz('yerler.json', yerleriGuncelle(await oku('yerler.json', {}), kayitlar));
await yaz('durum.json', durum);
console.log(`Toplam ${kayitlar.length} kayıt yazıldı.`);

// Hiçbir kaynak çalışmadıysa hata koduyla çık (otomatik yayın eski veriyi bozmasın)
if (Object.values(yeniler).every((v) => v === null)) process.exit(1);
