import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as bd from '../scripts/kaynaklar/bilgidanisma.mjs';
import * as uludag from '../scripts/kaynaklar/uludag.mjs';
import * as meram from '../scripts/kaynaklar/meram.mjs';
import * as yedas from '../scripts/kaynaklar/yedas.mjs';
import * as kayseri from '../scripts/kaynaklar/kayseri.mjs';
import * as aras from '../scripts/kaynaklar/aras.mjs';

const f = (ad) => readFileSync(new URL(`./fixtures/${ad}`, import.meta.url), 'utf8');
const ZAMAN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function ortakKontrol(liste) {
  expect(liste.length).toBeGreaterThan(0);
  const idler = new Set();
  for (const k of liste) {
    expect(k.id).toBeTruthy();
    expect(idler.has(k.id), `tekrar eden id: ${k.id}`).toBe(false);
    idler.add(k.id);
    expect(k.il).toMatch(/^\p{Lu}/u);
    expect(k.ilce).toBeTruthy();
    expect(k.baslangic).toMatch(ZAMAN);
    if (k.bitis) {
      expect(k.bitis).toMatch(ZAMAN);
      expect(k.bitis >= k.baslangic).toBe(true);
    }
    expect(Array.isArray(k.mahalleler)).toBe(true);
    expect(['planli', 'plansiz']).toContain(k.tur);
  }
}

describe('Çoruh / Fırat', () => {
  const liste = bd.ayristir(f('coruh.html'), 'coruh');
  it('ortak alanlar', () => ortakKontrol(liste));
  it('aynı saatteki mahalleleri tek kesintide toplar', () => {
    const k = liste.find((x) => x.ilce === 'Araklı' && x.baslangic === '2026-12-02T16:00');
    expect(k).toBeTruthy();
    expect(k.il).toBe('Trabzon');
    expect(k.mahalleler).toEqual(expect.arrayContaining(['Yolgören', 'Yeşilyurt', 'Türkeli']));
    expect(k.bitis).toBe('2026-12-02T16:30');
  });
  it('il seçeneklerini okur', () => {
    expect(bd.illeriOku('<option value="61">TRABZON</option>')).toEqual([{ kod: '61', ad: 'TRABZON' }]);
  });
});

describe('Uludağ', () => {
  const liste = uludag.ayristir(f('uludag.xml'), new Date('2026-11-29T12:00:00Z'));
  it('ortak alanlar', () => ortakKontrol(liste));
  it('yılsız tarihi doğru yıla oturtur', () => {
    const k = liste.find((x) => x.mahalleler.includes('Katırlı'));
    expect(k.baslangic).toBe('2026-12-04T09:00');
    expect(k.bitis).toBe('2026-12-04T17:00');
    expect(k.il).toBe('Bursa');
    expect(k.ilce).toBe('Gemlik');
    expect(k.neden).toBe('AG Hat Bakımı');
  });
  it('yıl tahmini yıl dönümünde çalışır', () => {
    expect(uludag.yilTahmin(3, 1, new Date('2026-12-30T00:00:00Z'))).toBe(2027);
    expect(uludag.yilTahmin(28, 12, new Date('2027-01-02T00:00:00Z'))).toBe(2026);
  });
  it('ilçe listesini sayfadan okur', () => {
    const ilceler = uludag.ilceleriOku(f('uludag-sayfa.html'));
    expect(ilceler.length).toBeGreaterThan(40);
    expect(ilceler.find((x) => x.ilce === 'GEMLİK')?.id).toBe(1343);
  });
});

describe('Meram', () => {
  const liste = meram.ayristir(JSON.parse(f('meram.json')));
  it('ortak alanlar', () => ortakKontrol(liste));
  it('plansız kesintiyi ve bilinmeyen bitişi işler', () => {
    const k = liste.find((x) => x.id === 'meram-4440852');
    expect(k.tur).toBe('plansiz');
    expect(k.bitis).toBeNull();
    expect(k.mahalleler).toEqual(['Yeşilyurt']);
    expect(k.ilce).toBe('Karapınar');
  });
});

describe('YEDAŞ', () => {
  const liste = yedas.ayristir(JSON.parse(f('yedas.json')));
  it('ortak alanlar', () => ortakKontrol(liste));
  it('birden çok zaman aralığını ayırır', () => {
    expect(yedas.araliklar('Başlangıç Zamanı\n05.12.2026 09:00:00\nBitiş Zamanı\n05.12.2026 17:00:00\nBaşlangıç Zamanı\n06.12.2026 09:00:00\nBitiş Zamanı\n06.12.2026 17:00:00')).toEqual([
      { baslangic: '2026-12-05T09:00', bitis: '2026-12-05T17:00' },
      { baslangic: '2026-12-06T09:00', bitis: '2026-12-06T17:00' },
    ]);
  });
  it('mahalle adındaki "MH." ve "M." eklerini temizler', () => {
    const hepsi = liste.flatMap((x) => x.mahalleler);
    expect(hepsi.some((m) => /\bMh\.?$|\bM\.$/i.test(m))).toBe(false);
  });
});

describe('Kayseri', () => {
  const liste = kayseri.ayristir(f('kayseri.html'));
  it('ortak alanlar', () => ortakKontrol(liste));
  it('serbest adresten mahalleleri çıkarır', () => {
    const k = liste.find((x) => x.ilce === 'Kocasinan' && x.mahalleler.includes('Cırgalan'));
    expect(k).toBeTruthy();
    expect(k.mahalleler).toEqual(expect.arrayContaining(['Yeşilyurt', 'Beyazşehir', 'Akcatepe']));
  });
});

describe('Aras', () => {
  const liste = aras.ayristir(JSON.parse(f('aras.json')).objects);
  it('ortak alanlar', () => ortakKontrol(liste));
  it('UTC zamanı Türkiye saatine çevirir ve ilçeden il adını atar', () => {
    const k = liste.find((x) => x.id === 'aras-4006001378');
    expect(k.baslangic).toBe('2026-12-06T09:00');
    expect(k.bitis).toBe('2026-12-06T17:00');
    expect(k.il).toBe('Erzincan');
    expect(k.ilce).toBe('Merkez');
    expect(k.mahalleler).toEqual(['Akyazı Fatih']);
  });
  it('"ve" ile ayrılan mahalleleri böler', () => {
    expect(aras.bolgeler('... Kesintiden etkilenen yerler: Atatürk ve Alpaslan Mahalleleri.')).toEqual(['Atatürk', 'Alpaslan']);
  });
});

import * as sedas from '../scripts/kaynaklar/sedas.mjs';
import * as dicle from '../scripts/kaynaklar/dicle.mjs';
import * as akedas from '../scripts/kaynaklar/akedas.mjs';

describe('SEDAŞ', () => {
  const liste = sedas.ayristir(JSON.parse(f('sedas.json')));
  it('ortak alanlar', () => ortakKontrol(liste));
  it('il alanında ilçe adı gelse de doğru ili bulur', () => {
    expect(sedas.ilBul('GÖLCÜK', 'KARTEPE')).toBe('Kocaeli');
    expect(sedas.ilBul('ERENLER', 'HENDEK')).toBe('Sakarya');
    expect(sedas.ilBul('DÜZCE', 'AKÇAKOCA')).toBe('Düzce');
  });
  it('bozuk saat yazımını düzeltir', () => {
    expect(sedas.saatDuzelt('17::0')).toBe('17:00');
    expect(sedas.saatDuzelt('9.30')).toBe('09:30');
  });
  it('Türkçe karaktersiz yazımı Türkçe yazımla birleştirir', () => {
    const k = liste.find((x) => x.ilce === 'Kartepe' && x.baslangic === '2026-12-01T09:00');
    expect(k.il).toBe('Kocaeli');
    expect(k.mahalleler).toContain('Maşukiye');
    expect(k.mahalleler).toContain('Şevkatiye');
    expect(k.mahalleler).not.toContain('Masukıye');
    expect(k.mahalleler.filter((m) => m === 'Serinlik').length).toBe(1);
  });
});

describe('Dicle EDAŞ', () => {
  const liste = dicle.ayristir(JSON.parse(f('dicle.json')));
  it('ortak alanlar', () => ortakKontrol(liste));
  it('parantezli mahalle adlarını temizler', () => {
    expect(dicle.mahalleler('YENİ(MERKEZ)|BAHÇELİEVLER(MERKEZ)|DİCLE')).toEqual(['Yeni', 'Bahçelievler', 'Dicle']);
    expect(dicle.mahalleler('Bulunamadi Bulunamadi')).toEqual([]);
  });
  it('ofsetsiz saati yerel kabul eder ve il/ilçe adlarını korur', () => {
    const k = liste.find((x) => x.il === 'Şırnak' && x.ilce === 'Merkez' && x.baslangic === '2026-12-02T09:00');
    expect(k).toBeTruthy();
    expect(k.mahalleler.length).toBeGreaterThan(0);
    expect(k.detay).not.toMatch(/E-PROTOKOL/);
  });
});

describe('Akedaş', () => {
  const liste = akedas.ayristir(JSON.parse(f('akedas.json')).list);
  it('ortak alanlar', () => ortakKontrol(liste));
  it('UTC saati Türkiye saatine çevirir', () => {
    const k = liste.find((x) => x.id.startsWith('akedas-000506643052'));
    expect(k.baslangic).toBe('2026-12-04T09:00');
    expect(k.ilce).toBe('Elbistan');
    expect(k.mahalleler).toEqual(['Türkören', 'Aksakal', 'Beştepe', 'Yalıntaş']);
  });
  it('serbest metinden mahalleleri ayıklar', () => {
    expect(akedas.bolgeler('Göksun İlçesine bağlı Yeşilköy Mahallesinin bir kısımları, Onikişubat İlçesine bağlı Şahinkayası ve Çamlıca Mahallelerinin bir kısımları'))
      .toEqual(['Yeşilköy', 'Şahinkayası', 'Çamlıca']);
    expect(akedas.bolgeler('Memiş Özdal Mahallesinde Bulunan Özel Trafolu Müşteriler.')).toEqual(['Memiş Özdal']);
    expect(akedas.bolgeler('Yeni Mahalle ve Kullar Mahallesinin bir kısımları')).toEqual(['Yenimahalle', 'Kullar']);
    expect(akedas.bolgeler('Beyoğlu , Şekeroba (KISMİ)')).toEqual(['Beyoğlu', 'Şekeroba']);
  });
  it('ilçe adlarını düzeltir', () => {
    expect(akedas.ilceAdi('Oniki şubat', 'Kahramanmaraş')).toBe('Onikişubat');
    expect(akedas.ilceAdi('Adıyaman Merkez', 'Adıyaman')).toBe('Merkez');
  });
});
