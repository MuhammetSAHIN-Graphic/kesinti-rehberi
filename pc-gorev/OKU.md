# Bilgisayardan veri görevi

Uludağ, Meram, Yeşilırmak, Aras, Dicle ve Akedaş siteleri GitHub'ın sunucularından açılmıyor. Bu görev onları bu
bilgisayardan çeker ve depoya gönderir (en sık 3 saatte bir, bilgisayar açıkken).

- Görev adı: **Kesinti Rehberi veri** (Windows Görev Zamanlayıcı)
- Ne yaptığı: `gunluk.txt`
- Hemen çalıştırmak için: `node pc-gorev/guncelle.mjs --simdi`
- Bu klasör taşınırsa görev yeniden kurulmalıdır.
- 36 saat veri gelmezse site o illerde "güncel veri alınamıyor" yazar.
