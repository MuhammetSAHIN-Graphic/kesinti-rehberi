// Yeşilırmak EDAŞ (Samsun, Ordu, Çorum, Amasya, Sinop)
// GET https://www.yedas.com/api/planli-kesinti-harita -> { result: { data: [ { id, title, details, address:[...] } ] } }
// details: "Başlangıç Zamanı\n04.12.2026 09:00:00\nBitiş Zamanı\n04.12.2026 17:00:00" (birden çok aralık olabilir)
import { getir } from '../http.mjs';
import { baslikYap, ilceTemizle, mahalleListesi, noktaliTarih, slugYap } from '../../src/lib/metin.js';

const KOD = 'yedas';

export function araliklar(details) {
  const sonuc = [];
  const re = /Başlangıç Zamanı\s*\n?\s*(\d{2}\.\d{2}\.\d{4})\s+(\d{2}:\d{2})[\s\S]*?Bitiş Zamanı\s*\n?\s*(\d{2}\.\d{2}\.\d{4})\s+(\d{2}:\d{2})/g;
  const gorulen = new Set();
  for (const m of String(details ?? '').matchAll(re)) {
    const ar = { baslangic: noktaliTarih(m[1], m[2]), bitis: noktaliTarih(m[3], m[4]) };
    const k = `${ar.baslangic}|${ar.bitis}`;
    if (gorulen.has(k)) continue;
    gorulen.add(k);
    sonuc.push(ar);
  }
  return sonuc;
}

export function ayristir(json) {
  const veri = json?.result?.data ?? [];
  const sonuc = [];
  for (const k of veri) {
    // Adresleri il+ilçe bazında grupla (bir kesinti birden çok ilçeyi etkileyebilir)
    const ilceler = new Map();
    for (const a of k.address ?? []) {
      const anahtar = `${slugYap(a.city_name)}|${slugYap(ilceTemizle(a.district_name, a.city_name))}`;
      if (!ilceler.has(anahtar)) ilceler.set(anahtar, { il: a.city_name, ilce: a.district_name, mah: [], sokak: [] });
      const g = ilceler.get(anahtar);
      g.mah.push(String(a.mah_name ?? '').replace(/\s+M\.?$/u, ''));
      if (a.street) g.sokak.push(baslikYap(a.street));
    }
    for (const ar of araliklar(k.details)) {
      if (!ar.baslangic) continue;
      for (const g of ilceler.values()) {
        const ilce = ilceTemizle(g.ilce, g.il);
        sonuc.push({
          id: `${KOD}-${k.id}-${slugYap(ilce)}-${ar.baslangic}`,
          kaynak: KOD,
          il: baslikYap(g.il),
          ilce,
          mahalleler: mahalleListesi(g.mah),
          detay: [...new Set(g.sokak)].slice(0, 80).join(', '),
          baslangic: ar.baslangic,
          bitis: ar.bitis && ar.bitis >= ar.baslangic ? ar.bitis : null,
          neden: k.title || 'Planlı çalışma',
          tur: 'planli',
        });
      }
    }
  }
  return sonuc;
}

export default {
  ad: 'Yeşilırmak EDAŞ',
  kod: KOD,
  site: 'https://www.yedas.com/planli-kesinti',
  iller: ['Amasya', 'Çorum', 'Ordu', 'Samsun', 'Sinop'],
  async cek() {
    return ayristir(await getir('https://www.yedas.com/api/planli-kesinti-harita', { tur: 'json', zamanAsimi: 60000 }));
  },
};
