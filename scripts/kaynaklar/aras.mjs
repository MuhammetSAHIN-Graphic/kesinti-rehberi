// Aras EDAŞ (Erzurum, Ağrı, Kars, Iğdır, Ardahan, Erzincan, Bayburt)
// POST https://arasedas.com/api/planli-bakim-kesintileri/paginated
//   body: { pageNumber, pageSize, orderBy: { plannedStartedAt: 'desc' }, filter: {} }
// Kayıt: { id, city, district ("ERZİNCAN MERKEZ"), plannedStartedAt (UTC), plannedEndedAt, description }
import { getir, bekle } from '../http.mjs';
import { baslikYap, ilceTemizle, isodanYerel, mahalleListesi } from '../../src/lib/metin.js';

const KOD = 'aras';

/** Serbest açıklamadan etkilenen bölge adlarını çıkarır. */
export function bolgeler(aciklama) {
  const m = String(aciklama ?? '').match(/etkilenecek (?:yerler|bölgeler)\s*[;:]\s*([\s\S]+)$/iu)
    ?? String(aciklama ?? '').match(/etkilenen yerler\s*[;:]\s*([\s\S]+)$/iu);
  if (!m) return [];
  return m[1]
    .replace(/\.\s*$/, '')
    .split(/,|;|\s+ve\s+|\s+VE\s+/u)
    .map((p) =>
      p
        .replace(/(^|\s)(Mahalleleri|Mahallesini|Mahallesi|Mahalle|MAHALLELERİ|MAHALLESİ|MAH\.?|Mah\.?|köyü|KÖYÜ|köyleri|KÖYLERİ)(?=\s|$)/gu, ' ')
        .replace(/^\s*(Merkez|MERKEZ)\s+/u, '')
        .replace(/^.*\s(Beldesi|BELDESİ)\s+/u, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((p) => p && !/\d/.test(p) && p.split(/\s+/).length <= 4);
}

/** "Erzincan İli MERKEZ İlçesi TR11124 CBS numaralı ..." gibi teknik kısımları kısaltır. */
function detayKisalt(aciklama) {
  return String(aciklama ?? '').replace(/\s+/g, ' ').trim().slice(0, 600);
}

export function ayristir(objeler) {
  return (objeler ?? []).flatMap((o) => {
    const baslangic = isodanYerel(o.plannedStartedAt);
    if (!baslangic || !o.city || o.city === 'DENEME') return [];
    const nedenM = String(o.description ?? '').match(/(\S+(?:\s+\S+)?)\s+(?:çalışması|çalışmasından|nedeniyle)/iu);
    return [
      {
        id: `${KOD}-${o.id}`,
        kaynak: KOD,
        il: baslikYap(o.city),
        ilce: ilceTemizle(o.district, o.city) || 'Merkez',
        mahalleler: mahalleListesi(bolgeler(o.description)),
        detay: detayKisalt(o.description),
        baslangic,
        bitis: isodanYerel(o.plannedEndedAt),
        neden: /işletme/i.test(nedenM?.[0] ?? '') ? 'İşletme çalışması' : /bakım/i.test(o.description) ? 'Bakım çalışması' : 'Planlı çalışma',
        tur: 'planli',
      },
    ];
  });
}

export default {
  ad: 'Aras EDAŞ',
  kod: KOD,
  site: 'https://arasedas.com/bilgilendirme/planli_bakim_kesintileri',
  iller: ['Ağrı', 'Ardahan', 'Bayburt', 'Erzincan', 'Erzurum', 'Iğdır', 'Kars'],
  async cek() {
    const sinir = Date.now() - 3 * 24 * 3600 * 1000;
    const sonuc = [];
    for (let sayfa = 1; sayfa <= 10; sayfa++) {
      const yanit = await getir('https://arasedas.com/api/planli-bakim-kesintileri/paginated', {
        method: 'POST',
        tur: 'json',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageNumber: sayfa, pageSize: 100, orderBy: { plannedStartedAt: 'desc' }, filter: {} }),
      });
      const objeler = yanit.objects ?? [];
      sonuc.push(...ayristir(objeler));
      const enEski = objeler.at(-1)?.plannedStartedAt;
      if (!yanit.hasNextPage || !enEski || new Date(enEski).getTime() < sinir) break;
      await bekle(800);
    }
    return sonuc;
  },
};
