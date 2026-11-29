// Meram EDAŞ (Konya, Aksaray, Karaman, Kırşehir, Nevşehir, Niğde)
// GET https://www.meramedas.com.tr/kesintiler/ajax -> JSON dizi (o an süren planlı + plansız kesintiler)
import { getir } from '../http.mjs';
import { baslikYap, ilceTemizle, isodanYerel, mahalleListesi } from '../../src/lib/metin.js';

const KOD = 'meram';

/** "2026-11-29T06:10:25" (saat dilimi yok, zaten Türkiye saati) -> "2026-11-29T06:10" */
function yerel(s) {
  if (!s || s.startsWith('0001')) return null;
  const m = String(s).match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return m ? m[1] : isodanYerel(s);
}

export function ayristir(dizi) {
  return (Array.isArray(dizi) ? dizi : []).flatMap((x) => {
    const baslangic = yerel(x.KESINTI_BASLAMA_TARIHI);
    if (!baslangic || !x.IL_ADI) return [];
    const sokaklar = String(x.CSBM_ADI ?? '').replace(/ Sok\.\/Cad\./g, '');
    return [
      {
        id: `${KOD}-${x.OUTAGE_NO}`,
        kaynak: KOD,
        il: baslikYap(x.IL_ADI),
        ilce: ilceTemizle(x.ILCE_ADI, x.IL_ADI),
        mahalleler: mahalleListesi([x.MAHALLE_ADI]),
        detay: [x.KOY_ADI && x.KOY_ADI !== 'MERKEZ' ? baslikYap(x.KOY_ADI) : '', sokaklar].filter(Boolean).join(' — '),
        baslangic,
        bitis: yerel(x.TAHMINI_COZUM_TARIHI),
        neden: x.IS_TIPI === 'PLANSIZ' ? 'Arıza (plansız kesinti)' : 'Planlı çalışma',
        tur: x.IS_TIPI === 'PLANSIZ' ? 'plansiz' : 'planli',
        etkilenenAbone: x.ETKILENEN_ABONE_SAYISI || null,
      },
    ];
  });
}

export default {
  ad: 'Meram EDAŞ',
  kod: KOD,
  site: 'https://www.meramedas.com.tr/tr/planli-kesintiler.html',
  iller: ['Aksaray', 'Karaman', 'Kırşehir', 'Konya', 'Nevşehir', 'Niğde'],
  async cek() {
    return ayristir(await getir('https://www.meramedas.com.tr/kesintiler/ajax', { tur: 'json' }));
  },
};
