// Bu bilgisayarda saat başı çalışır (Windows Görev Zamanlayıcı: "Kesinti Rehberi veri").
// GitHub'dan açılmayan dağıtım şirketlerinin listesini çeker, data/yerel.json'u depoya gönderir;
// gönderim GitHub'daki güncelleme ve yayını başlatır. Son başarılı gönderimden 3 saat geçmediyse hemen çıkar.
// Çalışma klasöründeki dosyalara dokunmaz; yanındaki "kopya" deposunda çalışır.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const KOPYA = path.join(KLASOR, 'kopya');
const DAMGA = path.join(KLASOR, 'son-gonderim.txt');
const GUNLUK = path.join(KLASOR, 'gunluk.txt');
const DEPO = 'https://github.com/MuhammetSAHIN-Graphic/kesinti-rehberi.git';
const GIT = existsSync('C:/Program Files/Git/cmd/git.exe') ? 'C:/Program Files/Git/cmd/git.exe' : 'git';
const SAAT = 3;

const yaz = (s) => {
  console.log(s);
  if (existsSync(GUNLUK) && statSync(GUNLUK).size > 300_000) rmSync(GUNLUK);
  appendFileSync(GUNLUK, `${new Date().toLocaleString('tr-TR')}  ${s}\n`, 'utf8');
};
const kos = (komut, args, cwd = KOPYA) =>
  execFileSync(komut, args, { cwd, encoding: 'utf8', windowsHide: true, timeout: 10 * 60e3, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }, stdio: ['ignore', 'pipe', 'pipe'] });
const git = (...a) => kos(GIT, a);

try {
  const son = existsSync(DAMGA) ? Number(readFileSync(DAMGA, 'utf8')) : 0;
  if (!process.argv.includes('--simdi') && Date.now() - son < SAAT * 3600e3 - 5 * 60e3) process.exit(0);

  if (!existsSync(path.join(KOPYA, '.git'))) {
    kos(GIT, ['clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', DEPO, KOPYA], KLASOR);
    git('sparse-checkout', 'set', 'data', 'scripts', 'src');
    git('config', 'user.name', 'kesinti-bot');
    git('config', 'user.email', 'actions@users.noreply.github.com');
  }
  const tazele = () => { git('fetch', '-q', '--depth', '1', 'origin', 'main'); git('reset', '-q', '--hard', 'origin/main'); };
  tazele();
  const cikti = kos(process.execPath, ['scripts/yerel-cek.mjs']);
  yaz(cikti.trim().replace(/\r?\n/g, ' | '));
  const dosya = path.join(KOPYA, 'data', 'yerel.json');
  const veri = readFileSync(dosya);
  for (let i = 1; ; i++) {
    git('add', 'data/yerel.json');
    git('commit', '-q', '-m', 'Bilgisayardan çekilen kesinti listeleri');
    try { git('push', '-q', 'origin', 'HEAD:main'); break; } catch (e) {
      if (i >= 4) throw e;
      tazele(); // bu arada GitHub kendi güncellemesini kaydetmiş; üstüne yeniden koy
      writeFileSync(dosya, veri);
    }
  }
  writeFileSync(DAMGA, String(Date.now()));
  yaz('gönderildi');
} catch (e) {
  yaz('HATA: ' + String(e.stderr || e.stdout || e.message).trim().slice(0, 600));
  process.exit(1);
}
