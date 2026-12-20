// GitHub'ın sunucularından açılmayan kaynakları bu bilgisayardan çeker ve data/yerel.json'a yazar.
// Kibar istek kuralları http.mjs'de; CAPTCHA / güvenlik duvarı aşılmaz. Başarısız kaynağın önceki listesi korunur.
import { readFile, writeFile } from 'node:fs/promises';
import { KAYNAKLAR } from './kaynaklar/index.mjs';
import { yerelSimdi } from './birlestir.mjs';

const YEREL = ['uludag', 'meram', 'yedas', 'aras', 'dicle', 'akedas'];
const DOSYA = new URL('../data/yerel.json', import.meta.url);

let veri = {};
try { veri = JSON.parse(await readFile(DOSYA, 'utf8')); } catch {}
let basarili = 0;
for (const k of KAYNAKLAR.filter((k) => YEREL.includes(k.kod))) {
  try {
    const liste = await k.cek();
    veri[k.kod] = { zaman: yerelSimdi(), liste };
    basarili++;
    console.log(`tamam ${k.kod}: ${liste.length} kayıt`);
  } catch (e) {
    console.log(`HATA ${k.kod}: ${e.message} ${e.cause?.code ?? ''}`);
  }
}
// Kaynak başına bir satır: dosya küçük kalır, değişiklikler okunabilir olur
await writeFile(DOSYA, '{\n' + Object.entries(veri).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n', 'utf8');
if (!basarili) process.exit(1);
