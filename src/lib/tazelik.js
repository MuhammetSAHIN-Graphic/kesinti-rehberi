// Verinin tazeliği ve hangi mahalle sayfalarının Google'a açık olacağı (site derlemesi, site haritası ve testler ortak kullanır).

/** Bir kaynaktan bu kadar saattir veri alınamadıysa "kesinti yok" denmez. */
export const TAZELIK_SAAT = 36;
/** Yalnızca o an süren kesintileri yayımlayan kaynakta (Meram) liste çok daha çabuk eskir. */
export const TAZELIK_SAAT_SUREN = 8;
/** Yaklaşan kesintisi olmayan mahalle sayfası, son kesintisinin üstünden bu kadar gün geçince noindex olur. */
export const DIZIN_GUN = 21;

const ms = (yerel) => Date.parse(yerel + ':00Z');

export function kaynakTazeligi(kaynak, simdi) {
  const son = kaynak?.sonBasari ?? (kaynak?.basarili ? kaynak.zaman : null);
  return { guncel: !!son && ms(simdi) - ms(son) <= (kaynak.yalnizSuren ? TAZELIK_SAAT_SUREN : TAZELIK_SAAT) * 36e5, son };
}

export const kesintiBitisi = (k) => k.bitis ?? k.baslangic.slice(0, 10) + 'T23:59';

/** Mahallenin kesintilerinden en az biri yaklaşıyor ya da son DIZIN_GUN gün içinde bittiyse sayfa dizine açıktır. */
export const dizineAcik = (liste, simdi) => liste.some((k) => ms(simdi) - ms(kesintiBitisi(k)) <= DIZIN_GUN * 864e5);
