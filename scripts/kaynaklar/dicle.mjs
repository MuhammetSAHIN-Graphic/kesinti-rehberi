// Dicle EDAŞ (Diyarbakır, Şanlıurfa, Mardin, Batman, Siirt, Şırnak)
// POST https://api.dedas.com.tr/api/v2/interruptions/getplannedqutages
//   body: { request: { interruptStartDate: 'YYYY-MM-DD', interruptStartDateEnd: 'YYYY-MM-DD', cityId: null, ... } }
// Kayıt: { id, ilAd, ilceAd, adres ("OLGUNLAR|BEŞAT|YENİ(MERKEZ)"), cadde, kesintibaslangic (yerel saat, ofsetsiz), kesintibitis, bilgitr, yayinlatr }
import { getir } from '../http.mjs';
import { baslikYap, ilceTemizle, mahalleListesi } from '../../src/lib/metin.js';

const KOD = 'dicle';

const yerel = (s) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(s ?? '')) ? String(s).slice(0, 16) : null);
const bos = (s) => !s || /^(Bulunamadi\s*)+$/iu.test(String(s).trim());

export function mahalleler(adres) {
  if (bos(adres)) return [];
  return mahalleListesi(
    String(adres)
      .split('|')
      .map((p) => p.replace(/\([^)]*\)?/g, ' ').replace(/\s+/g, ' ').trim()),
  );
}

export function nedenBul(bilgi) {
  const t = String(bilgi ?? '').toLocaleUpperCase('tr-TR');
  if (/BAKIM/u.test(t)) return 'Bakım çalışması';
  if (/MÜTEA?HHİT|MÜTEAAHİT/u.test(t)) return 'Müteahhit çalışması';
  if (/YATIRIM|TESİS/u.test(t)) return 'Yatırım çalışması';
  if (/SAYAÇ/u.test(t)) return 'Sayaç çalışması';
  return 'Planlı çalışma';
}

export function ayristir(json) {
  return (json?.data ?? []).flatMap((x) => {
    const baslangic = yerel(x.kesintibaslangic);
    if (!baslangic || x.yayinlatr === false || !x.ilAd) return [];
    const bitis = yerel(x.kesintibitis);
    const detay = [bos(x.cadde) ? '' : baslikYap(x.cadde), String(x.bilgitr ?? '').replace(/E-PROTOKOL ID:\s*\d+/giu, '')]
      .map((s) => s.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join(' — ');
    return [
      {
        id: `${KOD}-${x.id}`,
        kaynak: KOD,
        il: baslikYap(x.ilAd),
        ilce: ilceTemizle(x.ilceAd, x.ilAd) || 'Merkez',
        mahalleler: mahalleler(x.adres),
        detay: detay.slice(0, 700),
        baslangic,
        bitis: bitis && bitis > baslangic ? bitis : null,
        neden: nedenBul(x.bilgitr),
        tur: 'planli',
      },
    ];
  });
}

const gunYazi = (d) => d.toISOString().slice(0, 10);

export default {
  ad: 'Dicle EDAŞ',
  kod: KOD,
  site: 'https://www.dedas.com.tr/planli-kesintiler',
  iller: ['Batman', 'Diyarbakır', 'Mardin', 'Siirt', 'Şanlıurfa', 'Şırnak'],
  async cek() {
    const bas = new Date(Date.now() - 24 * 3600 * 1000);
    const bit = new Date(Date.now() + 45 * 24 * 3600 * 1000);
    const yanit = await getir('https://api.dedas.com.tr/api/v2/interruptions/getplannedqutages', {
      method: 'POST',
      tur: 'json',
      zamanAsimi: 90000,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request: { installationId: null, interruptStartDate: gunYazi(bas), interruptStartDateEnd: gunYazi(bit), districtId: null, cityId: null },
      }),
    });
    if (yanit?.succeeded === false) throw new Error(`Dicle EDAŞ: ${yanit.message ?? 'başarısız yanıt'}`);
    return ayristir(yanit);
  },
};
