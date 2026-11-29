// Açık yayın yapan ve otomatik okunabilen kaynaklar.
// Kapsam dışı (CAPTCHA / güvenlik duvarı / tarayıcı dışı istekleri reddediyor / adres verisi yok / liste yok):
// BEDAŞ, AYEDAŞ, Başkent, Toroslar, Gediz, Osmangazi, Akdeniz, Trakya (Turnstile), Çamlıbel (güvenlik duvarı),
// Vangölü (tarayıcı dışı istekleri 404'e yönlendiriyor), Menderes/ADM (sitede kesinti listesi yok).
import { coruh, firat } from './bilgidanisma.mjs';
import uludag from './uludag.mjs';
import meram from './meram.mjs';
import yedas from './yedas.mjs';
import kayseri from './kayseri.mjs';
import aras from './aras.mjs';
import sedas from './sedas.mjs';
import dicle from './dicle.mjs';
import akedas from './akedas.mjs';

export const KAYNAKLAR = [uludag, meram, yedas, coruh, aras, firat, kayseri, sedas, dicle, akedas];
