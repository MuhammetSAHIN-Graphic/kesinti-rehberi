// Çoruh EDAŞ ve Fırat EDAŞ aynı altyapıyı kullanıyor:
// GET /BilgiDanisma/GetKesintiler?yil=&ay=&il=&ilce=  ->  HTML tablo satırları
// Sütunlar: İl | İlçe | Tarih | Başlama | Bitiş | Neden | Etkilenen Bölgeler | Eklenme Tarihi
import { getir, bekle, tabloSatirlari } from '../http.mjs';
import { baslikYap, ilceTemizle, mahalleListesi, noktaliTarih, slugYap } from '../../src/lib/metin.js';

export function ayristir(html, kaynak) {
  const gruplar = new Map();
  for (const h of tabloSatirlari(html)) {
    if (h.length < 7) continue;
    const [il, ilce, tarih, bas, bit, neden, bolge] = h;
    const baslangic = noktaliTarih(tarih, bas);
    if (!baslangic) continue;
    let bitis = noktaliTarih(tarih, bit);
    if (bitis && bitis < baslangic) bitis = null; // gece yarısını geçen kesinti; bitişi bilinmiyor say
    const anahtar = [il, ilce, baslangic, bitis, neden].join('|');
    if (!gruplar.has(anahtar)) {
      gruplar.set(anahtar, {
        kaynak,
        il: baslikYap(il),
        ilce: ilceTemizle(ilce, il),
        mahalleler: [],
        detay: [],
        baslangic,
        bitis,
        neden: baslikYap(neden),
        tur: 'planli',
      });
    }
    const g = gruplar.get(anahtar);
    for (const parca of bolge.split(/\n|,/)) g.mahalleler.push(parca);
    g.detay.push(bolge.replace(/\n/g, ', '));
  }
  return [...gruplar.values()].map((g) => {
    const mahalleler = mahalleListesi(g.mahalleler);
    return {
      ...g,
      id: `${kaynak}-${slugYap(g.ilce)}-${g.baslangic}-${slugYap(mahalleler.join('-')).slice(0, 60)}`,
      mahalleler,
      detay: [...new Set(g.detay)].join(' / '),
    };
  });
}

/** Sayfadaki il seçeneklerini (<option value="61">TRABZON) okur. */
export function illeriOku(html) {
  return [...html.matchAll(/<option value="(\d+)"[^>]*>\s*([^<]+?)\s*<\/option>/g)].map((m) => ({ kod: m[1], ad: m[2] }));
}

export function kaynakOlustur({ ad, kod, taban, iller }) {
  return {
    ad,
    kod,
    site: `${taban}/BilgiDanisma/BakimProgramiveKesintiListesi`,
    iller,
    async cek() {
      const simdi = new Date();
      const aylar = [
        [simdi.getFullYear(), simdi.getMonth() + 1],
        simdi.getMonth() === 11 ? [simdi.getFullYear() + 1, 1] : [simdi.getFullYear(), simdi.getMonth() + 2],
      ];
      const sonuc = [];
      for (const il of iller) {
        for (const [yil, ay] of aylar) {
          const url = `${taban}/BilgiDanisma/GetKesintiler?yil=${yil}&ay=${ay}&il=${il.kod}&ilce=`;
          sonuc.push(...ayristir(await getir(url), kod));
          await bekle(800);
        }
      }
      return sonuc;
    },
  };
}

export const coruh = kaynakOlustur({
  ad: 'Çoruh EDAŞ',
  kod: 'coruh',
  taban: 'https://www.coruhedas.com.tr',
  iller: [
    { kod: '8', ad: 'Artvin' },
    { kod: '28', ad: 'Giresun' },
    { kod: '29', ad: 'Gümüşhane' },
    { kod: '53', ad: 'Rize' },
    { kod: '61', ad: 'Trabzon' },
  ],
});

export const firat = kaynakOlustur({
  ad: 'Fırat EDAŞ',
  kod: 'firat',
  taban: 'https://www.firatedas.com.tr',
  iller: [
    { kod: '12', ad: 'Bingöl' },
    { kod: '23', ad: 'Elazığ' },
    { kod: '44', ad: 'Malatya' },
    { kod: '62', ad: 'Tunceli' },
  ],
});
