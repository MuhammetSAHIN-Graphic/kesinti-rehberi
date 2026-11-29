// SEDAŞ (Sakarya, Kocaeli, Bolu, Düzce)
// POST https://www.sedas.com/Home/PostPlannedListAll (Kendo grid, form gövdesi)
//   City=-2 (tümü), StartDate/EndDate=YYYY-MM-DD, page, pageSize
// Kayıt: { ZPKNO, ZIL, ZILCE, ZMAHALLE ("ISTIKLAL, İSTİKLAL"), ZCSBM (sokaklar), ZPLANTAR "29.11.2026", ZBASSAAT, ZBITSAAT }
// Not: ZIL bazen il yerine ilçe adı içeriyor (GÖLCÜK, ERENLER); ilçe listesinden il bulunur.
import { getir, bekle } from '../http.mjs';
import { baslikYap, ilceTemizle, mahalleListesi, noktaliTarih, slugYap } from '../../src/lib/metin.js';

const KOD = 'sedas';

const ILCELER = {
  Kocaeli: ['Başiskele', 'Çayırova', 'Darıca', 'Derince', 'Dilovası', 'Gebze', 'Gölcük', 'İzmit', 'Kandıra', 'Karamürsel', 'Kartepe', 'Körfez'],
  Sakarya: ['Adapazarı', 'Akyazı', 'Arifiye', 'Erenler', 'Ferizli', 'Geyve', 'Hendek', 'Karapürçek', 'Karasu', 'Kaynarca', 'Kocaali', 'Pamukova', 'Sapanca', 'Serdivan', 'Söğütlü', 'Taraklı'],
  Bolu: ['Dörtdivan', 'Gerede', 'Göynük', 'Kıbrıscık', 'Mengen', 'Mudurnu', 'Seben', 'Yeniçağa'],
  Düzce: ['Akçakoca', 'Cumayeri', 'Çilimli', 'Gölyaka', 'Gümüşova', 'Kaynaşlı', 'Yığılca'],
};
const IL_SLUG = new Map(Object.keys(ILCELER).map((il) => [slugYap(il), il]));
const ILCEDEN_IL = new Map(Object.entries(ILCELER).flatMap(([il, l]) => l.map((i) => [slugYap(i), il])));

/** ZIL ve ZILCE'den doğru il adını bulur. */
export function ilBul(zil, zilce) {
  return IL_SLUG.get(slugYap(zil)) ?? ILCEDEN_IL.get(slugYap(zil)) ?? ILCEDEN_IL.get(slugYap(zilce)) ?? null;
}

/** Ham (büyük harf) yazımda Türkçe harf sayısı: "MAŞUKİYE" (2) > "MASUKIYE" (0). */
const turkceSkor = (s) => (s.match(/[ÇĞİÖŞÜ]/gu) ?? []).length;

/** "BÖLÜCEKOVA MERKEZ" / "SEPETLIPINAR SB" -> "BÖLÜCEKOVA" / "SEPETLIPINAR" */
const hamTemizle = (s) => {
  const h = s.toLocaleUpperCase('tr-TR').replace(/\s+(MERKEZ|SB)$/u, '').trim();
  return /OSB$|SANAYİ SİTESİ/u.test(h) ? '' : h;
};

/** Kaynakta görülen yazım hatalarını düzeltir: "17::0" -> "17:00", "9.30" -> "09:30". */
export function saatDuzelt(s) {
  const m = String(s ?? '').match(/(\d{1,2})\D*?(\d{1,2})?\D*$/);
  if (!m) return null;
  const sa = +m[1];
  const dk = m[2] ? +m[2].padEnd(2, '0') : 0;
  if (sa > 24 || dk > 59) return null;
  return `${String(sa).padStart(2, '0')}:${String(dk).padStart(2, '0')}`;
}

export function ayristir(json) {
  const veri = json?.Data ?? [];
  // Aynı mahallenin farklı yazımları için yanıt genelinde en Türkçe yazımı seç.
  const enIyi = new Map();
  for (const x of veri) {
    for (const p of String(x.ZMAHALLE ?? '').split(',')) {
      const h = hamTemizle(p);
      const k = slugYap(h);
      if (!k) continue;
      const eski = enIyi.get(k);
      if (!eski || turkceSkor(h) > turkceSkor(eski)) enIyi.set(k, h);
    }
  }
  return veri.flatMap((x) => {
    const il = ilBul(x.ZIL, x.ZILCE);
    const baslangic = noktaliTarih(x.ZPLANTAR, saatDuzelt(x.ZBASSAAT));
    if (!il || !baslangic) return [];
    const bitis = noktaliTarih(x.ZPLANTAR, saatDuzelt(x.ZBITSAAT));
    const ham = String(x.ZMAHALLE ?? '').split(',').map((p) => enIyi.get(slugYap(hamTemizle(p)))).filter(Boolean);
    const ilce = ilceTemizle(x.ZILCE, il) || 'Merkez';
    return [
      {
        id: `${KOD}-${x.ZPKNO ?? x.Id}-${slugYap(ilce)}-${baslangic}`,
        kaynak: KOD,
        il,
        ilce,
        mahalleler: mahalleListesi(ham),
        detay: baslikYap(String(x.ZCSBM ?? '').slice(0, 900)),
        baslangic,
        bitis: bitis && bitis > baslangic ? bitis : null,
        neden: 'Planlı çalışma',
        tur: 'planli',
      },
    ];
  });
}

const gunYazi = (d) => d.toISOString().slice(0, 10);

export default {
  ad: 'SEDAŞ',
  kod: KOD,
  site: 'https://www.sedas.com/Tr/SupplyContinuityUrl/PlannedView',
  iller: Object.keys(ILCELER).sort((a, b) => a.localeCompare(b, 'tr')),
  async cek() {
    const bas = new Date(Date.now() - 24 * 3600 * 1000);
    const bit = new Date(Date.now() + 60 * 24 * 3600 * 1000);
    const sonuc = [];
    const boyut = 500;
    for (let sayfa = 1; sayfa <= 10; sayfa++) {
      const govde = new URLSearchParams({
        sort: '', page: String(sayfa), pageSize: String(boyut), group: '', filter: '',
        City: '-2', District: '', Quarter: '', StartDate: gunYazi(bas), EndDate: gunYazi(bit),
      });
      const yanit = await getir('https://www.sedas.com/Home/PostPlannedListAll', {
        method: 'POST',
        tur: 'json',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: govde.toString(),
      });
      sonuc.push(...ayristir(yanit));
      if (sayfa * boyut >= (yanit.Total ?? 0)) break;
      await bekle(800);
    }
    return sonuc;
  },
};
