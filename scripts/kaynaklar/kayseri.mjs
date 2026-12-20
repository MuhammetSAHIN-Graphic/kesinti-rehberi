// Kayseri ve Civarı Elektrik (KCETAŞ) — Kayseri
// Sayfa: https://www.kcetas.com.tr/tr/planli-kesintiler-bakimlar
// İçinde "var matchedFeatures = [GeoJSON Feature...]" dizisi: properties { ilce, adres, tur, baslangic, bitis }
import { getir } from '../http.mjs';
import { baslikYap, kisaOzet, metindenMahalleler, slugYap } from '../../src/lib/metin.js';

const KOD = 'kayseri';

function yerel(s) {
  const m = String(s ?? '').match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return m ? m[1] : null;
}

export function ayristir(html) {
  const m = String(html).match(/matchedFeatures\s*=\s*(\[[\s\S]*?\]);\s*\n/);
  if (!m) throw new Error('Kayseri: sayfada kesinti dizisi bulunamadı (sayfa yapısı değişmiş olabilir)');
  const ozellikler = JSON.parse(m[1]);
  return ozellikler.flatMap((f) => {
    const p = f.properties ?? {};
    const baslangic = yerel(p.baslangic);
    if (!baslangic || !p.ilce) return [];
    const adres = String(p.adres ?? '').replace(/\s*\/\s*$/, '');
    const ilce = baslikYap(p.ilce);
    const mahalleler = metindenMahalleler(adres);
    return [
      {
        id: `${KOD}-${slugYap(ilce)}-${baslangic}-${kisaOzet(adres)}`,
        kaynak: KOD,
        il: 'Kayseri',
        ilce,
        mahalleler,
        detay: baslikYap(adres.replace(/\s+VE CİVARLARINDA/gu, '')),
        baslangic,
        bitis: yerel(p.bitis),
        neden: p.tur === 'Bildirimli' ? 'Planlı (bildirimli) çalışma' : baslikYap(p.tur || 'Kesinti'),
        tur: p.tur === 'Bildirimli' ? 'planli' : 'plansiz',
      },
    ];
  });
}

export default {
  ad: 'Kayseri ve Civarı Elektrik (KCETAŞ)',
  kod: KOD,
  site: 'https://www.kcetas.com.tr/tr/planli-kesintiler-bakimlar',
  iller: ['Kayseri'],
  async cek() {
    return ayristir(await getir('https://www.kcetas.com.tr/tr/planli-kesintiler-bakimlar'));
  },
};
