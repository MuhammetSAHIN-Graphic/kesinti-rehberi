// Yeni çekilen kesintileri eski veriyle birleştirir (saf fonksiyonlar, test edilebilir).
import { mahalleTemizle, slugYap } from '../src/lib/metin.js';

export const SAKLAMA_GUN = 45;

export function yerelSimdi(simdi = new Date()) {
  const t = new Date(simdi.getTime() + 3 * 3600 * 1000);
  return t.toISOString().slice(0, 16);
}

function gunEkle(yerel, gun) {
  const d = new Date(yerel + ':00Z');
  d.setUTCDate(d.getUTCDate() + gun);
  return d.toISOString().slice(0, 16);
}

/**
 * eski: önceki kayıtlar, yeniler: { kaynakKod: kayit[] | null } (null = o kaynak bu tur başarısız)
 * Kurallar:
 *  - Başarılı kaynakta: yeni liste esas; eskiden kalan ve henüz bitmemiş ama artık listede olmayan
 *    kayıtlar iptal edilmiş sayılıp atılır; bitmiş olanlar geçmiş olarak saklanır.
 *  - Başarısız kaynakta: eski kayıtlar olduğu gibi korunur.
 *  - SAKLAMA_GUN'den eski kayıtlar silinir.
 */
/** Aynı kaynak/ilçe/saat dilimindeki kayıtları tanımak için (kimlik biçimi değişse bile). */
const zamanAnahtari = (k) => [k.kaynak, slugYap(k.ilce), k.baslangic, k.bitis ?? ''].join('|');
/** Tamamen aynı içerikli kayıtlar (ör. Aras'ın aynı kesintiyi birkaç numarayla yayımlaması) */
const icerikAnahtari = (k) => [zamanAnahtari(k), k.mahalleler.map(slugYap).sort().join(','), k.neden ?? ''].join('|');

export function birlestir(eski, yeniler, simdi = new Date()) {
  const su = yerelSimdi(simdi);
  const esik = gunEkle(su, -SAKLAMA_GUN);
  const yeniZamanlar = new Set(Object.values(yeniler).flatMap((l) => (l ?? []).map(zamanAnahtari)));
  const sonuc = new Map();
  for (const k of eski) {
    const yeni = yeniler[k.kaynak];
    const bitti = (k.bitis ?? k.baslangic) < su;
    if (yeni === undefined || yeni === null) sonuc.set(k.id, k);
    // Başarılı kaynakta: bitmiş eski kayıt, yeni listede aynı zaman diliminde karşılığı yoksa geçmiş olarak kalır
    else if (bitti && !yeniZamanlar.has(zamanAnahtari(k))) sonuc.set(k.id, k);
  }
  for (const [, liste] of Object.entries(yeniler)) {
    for (const k of liste ?? []) sonuc.set(k.id, { ...sonuc.get(k.id), ...k });
  }
  const gorulen = new Set();
  return [...sonuc.values()]
    .map((k) => ({ ...k, mahalleler: k.mahalleler.filter((m) => mahalleTemizle(m)) }))
    .filter((k) => (k.bitis ?? k.baslangic) >= esik && k.il && k.ilce)
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic) || a.id.localeCompare(b.id))
    .filter((k) => {
      const a = icerikAnahtari(k);
      if (gorulen.has(a)) return false;
      gorulen.add(a);
      return true;
    });
}

/** Görülen tüm il/ilçe/mahalleleri kalıcı kayıtta biriktirir (sayfalar kaybolmasın diye). */
export function yerleriGuncelle(yerler, kayitlar) {
  const y = structuredClone(yerler ?? {});
  // Eskiden mahalle sanılıp kaydedilmiş sokak, sayı vb. adları at
  for (const il of Object.values(y)) for (const ilce of Object.values(il.ilceler)) for (const [s, ad] of Object.entries(ilce.mahalleler)) if (!mahalleTemizle(ad)) delete ilce.mahalleler[s];
  for (const k of kayitlar) {
    const il = (y[slugYap(k.il)] ??= { ad: k.il, ilceler: {} });
    const ilce = (il.ilceler[slugYap(k.ilce)] ??= { ad: k.ilce, mahalleler: {} });
    for (const m of k.mahalleler) ilce.mahalleler[slugYap(m)] ??= m;
  }
  return y;
}
