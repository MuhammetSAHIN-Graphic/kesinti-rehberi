import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { kaynakTazeligi, dizineAcik } from '../src/lib/tazelik.js';
import { ilceDuzelt, ilceTemizle, mahalleTemizle, noktasizDuzelt, slugYap } from '../src/lib/metin.js';
import { ayristir as meram } from '../scripts/kaynaklar/meram.mjs';
import { bolgeler } from '../scripts/kaynaklar/akedas.mjs';
import { ayristir as kayseri } from '../scripts/kaynaklar/kayseri.mjs';

describe('veri tazeliği', () => {
  const simdi = '2026-12-20T12:00';
  it('36 saatten eski ya da hiç alınamamış veriyi güncel saymaz', () => {
    expect(kaynakTazeligi({ basarili: false, sonBasari: '2026-12-19T06:00' }, simdi).guncel).toBe(true);
    expect(kaynakTazeligi({ basarili: false, sonBasari: '2026-12-18T23:00' }, simdi).guncel).toBe(false);
    expect(kaynakTazeligi({ basarili: false, zaman: simdi }, simdi).guncel).toBe(false);
    expect(kaynakTazeligi({ basarili: true, zaman: simdi }, simdi).guncel).toBe(true);
    expect(kaynakTazeligi(undefined, simdi).guncel).toBe(false);
    expect(kaynakTazeligi({ yalnizSuren: true, sonBasari: '2026-12-20T02:00' }, simdi).guncel).toBe(false);
  });
  it('yaklaşan ya da yeni bitmiş kesintisi olan mahalle dizine açıktır', () => {
    const k = (b) => ({ baslangic: b + 'T09:00', bitis: b + 'T17:00' });
    expect(dizineAcik([k('2026-12-25')], simdi)).toBe(true);
    expect(dizineAcik([k('2026-12-05')], simdi)).toBe(true);
    expect(dizineAcik([k('2026-11-20')], simdi)).toBe(false);
    expect(dizineAcik([], simdi)).toBe(false);
  });
  it('sayfa yapısı değişirse sessizce 0 kayıt dönmez', () => {
    expect(() => kayseri('<html></html>')).toThrow();
    expect(kayseri('var matchedFeatures = [];\n')).toEqual([]);
  });
});

describe('ilçe adı düzeltme', () => {
  it('I/İ ve Türkçe harf hatalarını düzeltir', () => {
    expect(ilceTemizle('DERELI', 'GIRESUN')).toBe('Dereli');
    expect(ilceTemizle('VAKFIKEBIR', 'TRABZON')).toBe('Vakfıkebir');
    expect(ilceDuzelt('Pazar / Rıze')).toBe('Pazar (Rize)');
    expect(ilceDuzelt('Midyat(Estel)')).toBe('Midyat (Estel)');
    expect(mahalleTemizle('AŞAĞI MURATLI MH. ( İPTAL )')).toBe('');
  });
  it('verideki hiçbir ilçenin sayfa adresini değiştirmez ve eğik çizgili ad bırakmaz', () => {
    const yerler = JSON.parse(readFileSync(new URL('../data/yerler.json', import.meta.url), 'utf8'));
    for (const il of Object.values(yerler)) for (const [slug, c] of Object.entries(il.ilceler)) {
      const ad = ilceDuzelt(c.ad);
      expect(slugYap(ad)).toBe(slug);
      expect(ad).not.toContain(' / ');
    }
  });
});

describe('SEDAŞ noktasız adlar', () => {
  it('yanlış ı harflerini düzeltir, gerçek ı harflerine ve adrese dokunmaz', () => {
    for (const [a, b] of [['Yenıköy', 'Yeniköy'], ['Ikızler', 'İkizler'], ['Demırcıler (Merkez)', 'Demirciler (Merkez)'], ['Kızıltepe', 'Kızıltepe'], ['Kırktepe', 'Kırktepe'], ['Altınova', 'Altınova']]) {
      expect(noktasizDuzelt(a)).toBe(b);
      expect(slugYap(b)).toBe(slugYap(a));
    }
  });
});

describe('birleşik yazılmış yerler', () => {
  const x = { KESINTI_BASLAMA_TARIHI: '2026-12-20T09:00:00', IL_ADI: 'NEVŞEHİR', OUTAGE_NO: 1, KOY_ADI: 'EĞRİKUYU, MERKEZ', MAHALLE_ADI: 'FATİH Mah., KÖYÜN KENDİSİ Mah., TUZKÖYÜ Mah.' };
  it('Meram: virgüllü mahalleleri ayırır, "köyün kendisi" yerine köy adını yazar', () => {
    const [k, ...kalan] = meram([{ ...x, ILCE_ADI: 'GÜLŞEHİR' }]);
    expect(kalan).toEqual([]);
    expect(k.mahalleler).toEqual(['Fatih', 'Tuzköyü', 'Eğrikuyu']);
  });
  it('Meram: birkaç ilçeyi ayrı kayıtlara böler, mahalleyi yanlış ilçeye yazmaz', () => {
    const l = meram([{ ...x, ILCE_ADI: 'GÜLŞEHİR, HACIBEKTAŞ' }]);
    expect(l.map((k) => k.ilce)).toEqual(['Gülşehir', 'Hacıbektaş']);
    expect(new Set(l.map((k) => k.id)).size).toBe(2);
    expect(l[0].mahalleler).toEqual([]);
    expect(l[0].detay).toContain('Tuzköyü');
  });
  it('Akedaş: parantez içindeki sokakları mahalle saymaz', () => {
    expect(bolgeler('ÇAMLITEPE (16., ŞEHİT HÜSEYİN AKAR); İSTİKLAL (37001., DR. SADIK AHMET); VADİ (A, B')).toEqual(['Çamlıtepe', 'İstiklal', 'Vadi']);
  });
  it('sokak, sayı ve tek harfi mahalle saymaz', () => {
    for (const ad of ['100', 'A', 'SOKAK', 'ERZURUM-TORTUM CADDESİ']) expect(mahalleTemizle(ad)).toBe('');
    expect(mahalleTemizle('SOKAKAĞZI')).toBe('Sokakağzı');
    expect(mahalleTemizle('15 TEMMUZ')).toBe('15 Temmuz');
  });
});
