# Kesinti Rehberi — kurulum ve işleyiş

Planlı elektrik kesintilerini il / ilçe / mahalle sayfaları olarak yayımlayan statik site (Astro + Cloudflare).

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run veri` | 10 dağıtım şirketinden kesintileri çeker, `data/` klasörüne yazar (~1,5 dk) |
| `npm run veri -- uludag meram` | Yalnızca seçilen kaynakları çeker |
| `npm test` | Veri çözücü ve birleştirme testleri |
| `npm run build` | Siteyi `dist/` klasörüne üretir (~9.900 sayfa, ~16 sn) |
| `npm run preview` | Üretilen siteyi http://localhost:4340 adresinde açar |

## Veri kaynakları (açık yayın yapanlar)

| Kaynak | İller | Yöntem |
|---|---|---|
| Uludağ EDAŞ | Bursa, Balıkesir, Çanakkale, Yalova | İlçe başına POST (sec.asp) |
| Yeşilırmak EDAŞ | Samsun, Ordu, Çorum, Amasya, Sinop | JSON API |
| Çoruh EDAŞ | Trabzon, Rize, Artvin, Giresun, Gümüşhane | İl/ay başına HTML tablo |
| Fırat EDAŞ | Elazığ, Malatya, Bingöl, Tunceli | Çoruh ile aynı altyapı |
| Aras EDAŞ | Erzurum, Ağrı, Kars, Iğdır, Ardahan, Erzincan, Bayburt | JSON API (sayfalı) — mahalle adları serbest metinden, kalite orta |
| Meram EDAŞ | Konya, Aksaray, Karaman, Kırşehir, Nevşehir, Niğde | JSON — yalnızca o an süren kesintiler |
| KCETAŞ | Kayseri | Sayfadaki GeoJSON |
| SEDAŞ | Sakarya, Kocaeli, Bolu, Düzce | Form POST (PostPlannedListAll) — yalnızca 1–3 gün sonrası yayımlanıyor; mahalle adlarının Türkçe karaktersiz yazımları birleştirilir |
| Dicle EDAŞ | Diyarbakır, Şanlıurfa, Mardin, Batman, Siirt, Şırnak | JSON API (tarih aralığıyla) |
| Akedaş | Kahramanmaraş, Adıyaman | JSON API — saatler UTC gelir, mahalleler serbest metinden |

**Alınmayanlar ve nedeni:** BEDAŞ ve Çamlıbel (güvenlik duvarı), AYEDAŞ / Başkent / Toroslar / Osmangazi (reCAPTCHA),
Trakya (Cloudflare Turnstile), Gediz (bot koruması), Vangölü (tarayıcı dışı istekleri 404'e yönlendiriyor),
Akdeniz (açık API'de adres yok), Menderes/ADM (sitede kesinti listesi yayımlanmıyor). 21 şirketin tamamı incelendi. **Kural:** CAPTCHA ya da güvenlik duvarı asla aşılmaz; bot kendini tarayıcı gibi göstermez.

Bir kaynak başarısız olursa önceki verisi korunur ve `/kapsam/` sayfasında "veri alınamadı" yazar.
Kaynak sitesi değişirse ilgili `scripts/kaynaklar/*.mjs` dosyası ve `tests/fixtures/` örneği güncellenir.

## Yayına alma (bir kez yapılacak)

1. **Alan adı** al, sonra `src/config/site.js` (url, ad) ve `public/robots.txt` içindeki adresi güncelle.
2. Bu klasörü **GitHub**'da özel (private) bir depoya yükle.
3. Cloudflare'de bir **API token** oluştur ("Edit Cloudflare Workers" şablonu). GitHub deposunda
   Settings → Secrets → Actions'a `CLOUDFLARE_API_TOKEN` ve `CLOUDFLARE_ACCOUNT_ID` ekle.
4. Actions sekmesinden "Kesintileri güncelle ve yayınla" iş akışını bir kez elle çalıştır. Sonrasında saatte bir kendisi çalışır (depo herkese açık; Actions dakikası sınırsız).
5. Cloudflare'de Worker'a özel alan adını bağla, **Google Search Console**'a ekle ve `sitemap-index.xml` gönder.
6. AdSense onayı gelince `src/config/site.js` → `adsenseKimlik` doldurulur (çerez onayı da eklenmeli).

## Dosya yapısı

- `scripts/kaynaklar/` — her dağıtım şirketi için çekici + çözücü
- `scripts/birlestir.mjs` — yeni veriyi eskisiyle birleştirir (45 gün geçmiş tutulur, mükerrerler atılır)
- `data/kesintiler.json` — tüm kayıtlar · `data/yerler.json` — görülen tüm il/ilçe/mahalleler (sayfalar silinmesin diye kalıcı) · `data/durum.json` — kaynak durumları
- `src/pages/[il]/[ilce]/[mahalle]/` — sayfa şablonları
