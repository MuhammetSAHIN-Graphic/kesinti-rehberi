// Akedaş (Kahramanmaraş, Adıyaman)
// GET https://websiteproxyapi.akedasdagitim.com.tr/ScheduleAndInterruptions            -> { list: [ { id } ] }
// GET https://websiteproxyapi.akedasdagitim.com.tr/ScheduleAndInterruptions/{id}/programTables -> { list: [...] }
// Kayıt: { id, name (il), district ("Elbistan Merkez"), reasonForInterruption, outageStartDateTime (UTC, "2026-12-03 06:00:00"),
//          outageEndDateTime, affectedAreas (serbest metin), pmNumber }
import { getir } from '../http.mjs';
import { baslikYap, ilceTemizle, isodanYerel, mahalleListesi } from '../../src/lib/metin.js';

const KOD = 'akedas';
const TABAN = 'https://websiteproxyapi.akedasdagitim.com.tr/ScheduleAndInterruptions';

const ILCE_DUZELT = { 'ELBİSTAN MERKEZ': 'Elbistan', 'ONİKİ ŞUBAT': 'Onikişubat' };

export function ilceAdi(district, il) {
  const t = String(district ?? '').replace(/\s+/g, ' ').trim();
  return ILCE_DUZELT[t.toLocaleUpperCase('tr-TR')] ?? (ilceTemizle(t, il) || 'Merkez');
}

const utc = (s) => (s ? isodanYerel(String(s).trim().replace(' ', 'T') + 'Z') : null);

const ANAHTAR = /\s*(MAHALLELERİNİN|MAHALLESİNİN|MAHALLESİNDE|MAHALLELERİ|MAHALLERİ|MAHALLESİ|MAHALLE|KÖYLERİNİN|KÖYLERİ|KÖYÜNÜN|KÖYÜ|BİR ?KIS|BİR BÖLÜM|\(KISMİ\)|BULUNAN|HAT ÜZERİNDE)(?=\s|$|\.|,)/u;

/** "Türkören, Aksakal ve Yalıntaş Mahallelerinin bir kısımları" -> ["Türkören", "Aksakal", "Yalıntaş"] */
export function bolgeler(metin) {
  // "ÇAMLITEPE (16., ŞEHİT HÜSEYİN AKAR); FATİH (6282)" biçiminde parantez içi sokaklardır, mahalle değil
  let t = String(metin ?? '').toLocaleUpperCase('tr-TR').replace(/\s+/g, ' ');
  while (/\([^()]*\)/.test(t)) t = t.replace(/\([^()]*\)/g, ' ');
  t = t.replace(/\([^)]*$/, ' ').replace(/ +/g, ' ');
  const parcalar = t.split(/,|;|=|\.\s|\.$|\s+VE\s+/u);
  const sonuc = [];
  for (let p of parcalar) {
    p = p.replace(/^.*\sİLÇESİ(?:NE BAĞLI)?\s+/u, '').trim();
    const m = p.match(ANAHTAR);
    let ad = m ? p.slice(0, m.index).trim() : p;
    if (ad === 'YENİ' && m && /^\s*MAHALLE/u.test(m[0])) ad = 'YENİMAHALLE';
    if (!ad || /\d/.test(ad) || ad.split(' ').length > 3 || /TRAFO|MÜŞTERİ/u.test(ad)) continue;
    sonuc.push(ad);
  }
  return mahalleListesi(sonuc);
}

export function ayristir(liste) {
  return (liste ?? []).flatMap((x) => {
    const baslangic = utc(x.outageStartDateTime);
    if (!baslangic || x.deleted || !x.name) return [];
    const bitis = utc(x.outageEndDateTime);
    const neden = baslikYap(String(x.reasonForInterruption ?? '').replace(/^[\s/]+/, '').trim().toLocaleLowerCase('tr-TR'));
    return [
      {
        id: `${KOD}-${x.pmNumber || x.id}-${baslangic}`,
        kaynak: KOD,
        il: baslikYap(x.name),
        ilce: ilceAdi(x.district, x.name),
        mahalleler: bolgeler(x.affectedAreas),
        detay: String(x.affectedAreas ?? '').replace(/\s+/g, ' ').trim().slice(0, 700),
        baslangic,
        bitis: bitis && bitis > baslangic ? bitis : null,
        neden: neden || 'Planlı çalışma',
        tur: 'planli',
      },
    ];
  });
}

export default {
  ad: 'Akedaş',
  kod: KOD,
  site: 'https://www.akedasdagitim.com.tr/programli-kesintiler',
  iller: ['Adıyaman', 'Kahramanmaraş'],
  async cek() {
    const ust = await getir(TABAN, { tur: 'json' });
    const id = ust?.list?.[0]?.id;
    if (!id) throw new Error('Akedaş: kesinti listesi kimliği bulunamadı');
    const tablo = await getir(`${TABAN}/${encodeURIComponent(id)}/programTables`, { tur: 'json', zamanAsimi: 60000 });
    return ayristir(tablo?.list);
  },
};
