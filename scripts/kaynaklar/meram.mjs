// Meram EDAŞ (Konya, Aksaray, Karaman, Kırşehir, Nevşehir, Niğde)
// GET https://www.meramedas.com.tr/kesintiler/ajax -> JSON dizi (o an süren planlı + plansız kesintiler)
import { getir } from '../http.mjs';
import { baslikYap, ilceTemizle, isodanYerel, mahalleListesi, slugYap } from '../../src/lib/metin.js';

const KOD = 'meram';

/** "2026-11-29T06:10:25" (saat dilimi yok, zaten Türkiye saati) -> "2026-11-29T06:10" */
function yerel(s) {
  if (!s || s.startsWith('0001')) return null;
  const m = String(s).match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return m ? m[1] : isodanYerel(s);
}

const bol = (s) => String(s ?? '').split(',').map((p) => p.trim()).filter(Boolean);

/** "Fatih Mah., Köyün Kendisi Mah., Tuzköyü Mah." + köy "Eğrikuyu, Merkez" -> ["Fatih", "Tuzköyü", "Eğrikuyu"] */
export function yerler(mahalle, koy) {
  const kendisi = /^KÖYÜN KENDİSİ/u;
  const mah = bol(mahalle).filter((m) => !kendisi.test(m.toLocaleUpperCase('tr-TR')));
  const koyler = bol(koy).filter((k) => k.toLocaleUpperCase('tr-TR') !== 'MERKEZ');
  return mahalleListesi([...mah, ...koyler]);
}

export function ayristir(dizi) {
  return (Array.isArray(dizi) ? dizi : []).flatMap((x) => {
    const baslangic = yerel(x.KESINTI_BASLAMA_TARIHI);
    if (!baslangic || !x.IL_ADI) return [];
    const sokaklar = String(x.CSBM_ADI ?? '').replace(/ Sok\.\/Cad\./g, '');
    const mahalleler = yerler(x.MAHALLE_ADI, x.KOY_ADI);
    const ilceler = bol(x.ILCE_ADI);
    const cok = ilceler.length > 1; // birkaç ilçe tek kayıtta: hangi mahallenin hangi ilçede olduğu yazmıyor
    return (ilceler.length ? ilceler : ['Merkez']).map((ilce) => (
      {
        id: `${KOD}-${x.OUTAGE_NO}${cok ? '-' + slugYap(ilce) : ''}`,
        kaynak: KOD,
        il: baslikYap(x.IL_ADI),
        ilce: ilceTemizle(ilce, x.IL_ADI),
        mahalleler: cok ? [] : mahalleler,
        detay: [cok ? `${ilceler.map((i) => ilceTemizle(i, x.IL_ADI)).join(', ')} ilçelerinde: ${mahalleler.join(', ')}` : '', sokaklar].filter(Boolean).join(' — '),
        baslangic,
        bitis: yerel(x.TAHMINI_COZUM_TARIHI),
        neden: x.IS_TIPI === 'PLANSIZ' ? 'Arıza (plansız kesinti)' : 'Planlı çalışma',
        tur: x.IS_TIPI === 'PLANSIZ' ? 'plansiz' : 'planli',
        etkilenenAbone: x.ETKILENEN_ABONE_SAYISI || null,
      }
    ));
  });
}

export default {
  ad: 'Meram EDAŞ',
  kod: KOD,
  yalnizSuren: true, // liste yalnızca o an süren kesintileri içerir; "yarın kesinti yok" denemez
  site: 'https://www.meramedas.com.tr/tr/planli-kesintiler.html',
  iller: ['Aksaray', 'Karaman', 'Kırşehir', 'Konya', 'Nevşehir', 'Niğde'],
  async cek() {
    return ayristir(await getir('https://www.meramedas.com.tr/kesintiler/ajax', { tur: 'json' }));
  },
};
