// Uludağ EDAŞ (Bursa, Balıkesir, Çanakkale, Yalova)
// Sayfa: https://www.uedas.com.tr/tr/kesintiler  -> içinde "uavt=[...]" il/ilçe/mahalle listesi
// Veri:  POST /planli-kesintiler/sec.asp  (ilce=<id>)  -> <kesinti><metinTablo>&lt;tr&gt;... </metinTablo></kesinti>
// Satır: "4 Aralık Cuma" | "09:00-17:00" | Neden | İl | İlçe | Mahalle | Sokak/bölge listesi
import { getir, bekle, htmlCoz, tabloSatirlari } from '../http.mjs';
import { AYLAR, baslikYap, ilceTemizle, mahalleListesi, slugYap, yerelZaman } from '../../src/lib/metin.js';

const KOD = 'uludag';

/** Yılı yazılmamış "4 Aralık" tarihine, bugüne en yakın yılı verir. */
export function yilTahmin(gun, ayNo, bugun = new Date()) {
  let enIyi = null;
  for (const y of [bugun.getFullYear() - 1, bugun.getFullYear(), bugun.getFullYear() + 1]) {
    const fark = Math.abs(Date.UTC(y, ayNo - 1, gun) - bugun.getTime());
    if (!enIyi || fark < enIyi.fark) enIyi = { y, fark };
  }
  return enIyi.y;
}

export function ayristir(xml, bugun = new Date()) {
  const gruplar = new Map();
  for (const blok of String(xml).matchAll(/<metinTablo>([\s\S]*?)<\/metinTablo>/g)) {
    for (const h of tabloSatirlari(htmlCoz(blok[1]))) {
      if (h.length < 6) continue;
      const [tarihMetni, saatler, neden, il, ilce, mahalle, bolgeler = ''] = h;
      const tm = tarihMetni.match(/(\d{1,2})\s+(\p{L}+)/u);
      if (!tm) continue;
      const ayNo = AYLAR.findIndex((a) => a.toLocaleLowerCase('tr') === tm[2].toLocaleLowerCase('tr')) + 1;
      if (!ayNo) continue;
      const gun = +tm[1];
      const yil = yilTahmin(gun, ayNo, bugun);
      const sm = saatler.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
      const baslangic = yerelZaman(yil, ayNo, gun, sm ? +sm[1] : 0, sm ? +sm[2] : 0);
      let bitis = sm ? yerelZaman(yil, ayNo, gun, +sm[3], +sm[4]) : null;
      if (bitis && bitis < baslangic) bitis = null;
      const anahtar = [il, ilce, baslangic, bitis, neden].join('|');
      if (!gruplar.has(anahtar)) {
        gruplar.set(anahtar, {
          kaynak: KOD,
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
      g.mahalleler.push(mahalle);
      g.detay.push(`${baslikYap(mahalle)}: ${bolgeler.split('\n').map(baslikYap).join(', ')}`);
    }
  }
  return [...gruplar.values()].map((g) => {
    const mahalleler = mahalleListesi(g.mahalleler);
    return {
      ...g,
      id: `${KOD}-${slugYap(g.ilce)}-${g.baslangic}-${slugYap(mahalleler.join('-')).slice(0, 60)}`,
      mahalleler,
      detay: [...new Set(g.detay)].join(' / '),
    };
  });
}

/** Sayfadaki uavt dizisinden ilçe kimliklerini çıkarır. */
export function ilceleriOku(sayfa) {
  const m = String(sayfa).match(/uavt=(\[[\s\S]*?\n\])/);
  if (!m) throw new Error('Uludağ: uavt listesi bulunamadı (sayfa yapısı değişmiş olabilir)');
  const iller = JSON.parse(m[1]);
  return iller.flatMap((il) => il.alt.map((ilce) => ({ id: ilce.id, il: il.adi, ilce: ilce.adi })));
}

export default {
  ad: 'Uludağ EDAŞ',
  kod: KOD,
  site: 'https://www.uedas.com.tr/tr/kesintiler',
  iller: ['Balıkesir', 'Bursa', 'Çanakkale', 'Yalova'],
  async cek() {
    const ilceler = ilceleriOku(await getir('https://www.uedas.com.tr/tr/kesintiler'));
    const sonuc = [];
    for (const ilce of ilceler) {
      await bekle(700);
      const xml = await getir('https://www.uedas.com.tr/planli-kesintiler/sec.asp', {
        method: 'POST',
        body: new URLSearchParams({ ilce: String(ilce.id) }),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      });
      sonuc.push(...ayristir(xml));
    }
    return sonuc;
  },
};
