import { iller } from '../lib/veri.js';

// [ad, alt yazı, url] — küçük tutmak için dizi biçiminde
export function GET() {
  const d = [];
  for (const il of iller) {
    d.push([il.ad, 'il', `/${il.slug}/`]);
    for (const ilce of il.ilceler) {
      d.push([ilce.ad, `ilçe · ${il.ad}`, `/${il.slug}/${ilce.slug}/`]);
      for (const m of ilce.mahalleler) d.push([m.ad, `${ilce.ad}, ${il.ad}`, `/${il.slug}/${ilce.slug}/${m.slug}/`]);
    }
  }
  return new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
