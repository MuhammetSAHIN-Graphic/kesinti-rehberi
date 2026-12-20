// Derleme sırasında data/*.json dosyalarını okuyup sayfalar için dizinler kurar.
import kesintilerHam from '../../data/kesintiler.json';
import yerlerHam from '../../data/yerler.json';
import durumHam from '../../data/durum.json';
import { slugYap, ilceDuzelt, noktasizDuzelt } from './metin.js';
import { kaynakTazeligi, kesintiBitisi } from './tazelik.js';

// Eski durum dosyalarında il listesi { kod, ad } nesneleri olabilir; adlara indir.
for (const k of Object.values(durumHam.kaynaklar ?? {})) k.iller = (k.iller ?? []).map((i) => (typeof i === "string" ? i : i.ad));
export const durum = durumHam;
export const SIMDI = durumHam.guncelleme; // "YYYY-MM-DDTHH:mm" (Türkiye saati)
export const BUGUN = SIMDI.slice(0, 10);

const SEDAS_ILLERI = new Set(['bolu', 'duzce', 'kocaeli', 'sakarya']);
const mahalleAdi = (ilSlug, ad) => (SEDAS_ILLERI.has(ilSlug) ? noktasizDuzelt(ad) : ad);

const kesintiler = kesintilerHam.map((k) => ({
  ...k,
  ilce: ilceDuzelt(k.ilce),
  mahalleler: k.mahalleler.map((m) => mahalleAdi(slugYap(k.il), m)),
  ilSlug: slugYap(k.il),
  ilceSlug: slugYap(k.ilce),
  mahalleSluglar: k.mahalleler.map(slugYap),
}));

export const bittiMi = (k) => kesintiBitisi(k) < SIMDI;
export const suruyorMu = (k) => k.baslangic <= SIMDI && !bittiMi(k);

/** Yaklaşan (süren dahil) ve geçmiş olarak ayırır. */
export function ayir(liste) {
  const yaklasan = liste.filter((k) => !bittiMi(k)).sort((a, b) => a.baslangic.localeCompare(b.baslangic));
  const gecmis = liste.filter(bittiMi).sort((a, b) => b.baslangic.localeCompare(a.baslangic));
  return { yaklasan, gecmis };
}

/** Kesintileri gün gün gruplar: [{ gun: 'YYYY-MM-DD', liste: [...] }] */
export function gunlereBol(liste) {
  const m = new Map();
  for (const k of liste) {
    const g = k.baslangic.slice(0, 10);
    if (!m.has(g)) m.set(g, []);
    m.get(g).push(k);
  }
  return [...m.entries()].map(([gun, l]) => ({ gun, liste: l }));
}

// İl -> ilçe -> mahalle ağacı (yerler.json kalıcı kayıttır; eski mahalleler de sayfa olarak kalır)
export const iller = Object.entries(yerlerHam)
  .map(([ilSlug, il]) => ({
    slug: ilSlug,
    ad: il.ad,
    ilceler: Object.entries(il.ilceler)
      .map(([ilceSlug, ilce]) => ({
        slug: ilceSlug,
        ad: ilceDuzelt(ilce.ad),
        mahalleler: Object.entries(ilce.mahalleler)
          .map(([slug, ad]) => ({ slug, ad: mahalleAdi(ilSlug, ad) }))
          .sort((a, b) => a.ad.localeCompare(b.ad, 'tr')),
      }))
      .sort((a, b) => a.ad.localeCompare(b.ad, 'tr')),
  }))
  .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));

export const ilKesintileri = (il) => kesintiler.filter((k) => k.ilSlug === il);
export const ilceKesintileri = (il, ilce) => kesintiler.filter((k) => k.ilSlug === il && k.ilceSlug === ilce);
export const mahalleKesintileri = (il, ilce, mah) =>
  kesintiler.filter((k) => k.ilSlug === il && k.ilceSlug === ilce && k.mahalleSluglar.includes(mah));

export const tumKesintiler = kesintiler;

/** Hangi kaynak hangi ili kapsıyor (kapsam sayfası ve uyarılar için) */
export function ilKaynagi(ilAd) {
  return Object.values(durum.kaynaklar).find((k) => (k.iller ?? []).includes(ilAd));
}

/** İlin verisi taze mi? { guncel, son } — guncel false ise "kesinti yok" denmez, "veri alınamıyor" denir. */
export const ilTazeligi = (ilAd) => kaynakTazeligi(ilKaynagi(ilAd), SIMDI);

// Türkiye'nin 81 ili — kapsam sayfasında "henüz yok" listesini göstermek için
export const TUM_ILLER = ['Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kilis','Kırıkkale','Kırklareli','Kırşehir','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Şanlıurfa','Siirt','Sinop','Sivas','Şırnak','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'];
