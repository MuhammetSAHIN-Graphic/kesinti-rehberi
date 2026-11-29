import { describe, it, expect } from 'vitest';
import { baslikYap, slugYap, mahalleTemizle, ilceTemizle, metindenMahalleler, isodanYerel, tarihYazi } from '../src/lib/metin.js';
import { birlestir, yerleriGuncelle } from '../scripts/birlestir.mjs';

describe('metin', () => {
  it('Türkçe başlık ve slug', () => {
    expect(baslikYap('AKÇAABAT')).toBe('Akçaabat');
    expect(baslikYap('İSTİKLAL')).toBe('İstiklal');
    expect(baslikYap('MERKEZ-FATİH')).toBe('Merkez-Fatih');
    expect(slugYap('Gaziosmanpaşa')).toBe('gaziosmanpasa');
    expect(slugYap('15 Nolu Katırlı')).toBe('15-nolu-katirli');
    expect(slugYap('Iğdır')).toBe('igdir');
  });
  it('mahalle ve ilçe temizliği', () => {
    expect(mahalleTemizle('YEŞİLYURT Mah.')).toBe('Yeşilyurt');
    expect(mahalleTemizle('DERELER MH.')).toBe('Dereler');
    expect(mahalleTemizle('ÇATAK MAH. ')).toBe('Çatak');
    expect(ilceTemizle('ERZİNCAN MERKEZ', 'ERZİNCAN')).toBe('Merkez');
    expect(ilceTemizle('KAĞIZMAN', 'KARS')).toBe('Kağızman');
  });
  it('serbest metinden mahalle', () => {
    expect(metindenMahalleler('ŞEKER MAH. NAYMAN SOK., TAKSİM SOK. VE CİVARLARINDA / ANBAR MAH. NAYMAN SOK.')).toEqual(['Şeker', 'Anbar']);
  });
  it('zaman çevirme ve yazı', () => {
    expect(isodanYerel('2026-12-06T06:00:00.000Z')).toBe('2026-12-06T09:00');
    expect(isodanYerel('0001-01-01T00:00:00')).toBeNull();
    expect(tarihYazi('2026-12-04T09:00')).toBe('4 Aralık 2026 Cuma');
  });
});

describe('birleştirme', () => {
  const simdi = new Date('2026-11-29T09:00:00Z'); // TR 12:00
  const k = (id, kaynak, baslangic, bitis) => ({ id, kaynak, il: 'Bursa', ilce: 'Gemlik', mahalleler: ['Ata'], baslangic, bitis, tur: 'planli' });
  it('başarısız kaynağın eski kayıtlarını korur, başarılıdakinin iptallerini atar', () => {
    const eski = [k('a', 'uludag', '2026-12-01T09:00', '2026-12-01T17:00'), k('b', 'meram', '2026-12-01T09:00', '2026-12-01T17:00'), k('c', 'uludag', '2026-11-20T09:00', '2026-11-20T17:00')];
    const sonuc = birlestir(eski, { uludag: [k('d', 'uludag', '2026-12-02T09:00', '2026-12-02T17:00')], meram: null }, simdi);
    expect(sonuc.map((x) => x.id)).toEqual(['c', 'b', 'd']);
  });
  it('45 günden eski kayıtları siler', () => {
    const sonuc = birlestir([k('x', 'uludag', '2026-09-01T09:00', '2026-09-01T17:00')], {}, simdi);
    expect(sonuc).toEqual([]);
  });
  it('yer kaydını biriktirir', () => {
    const y = yerleriGuncelle({}, [k('a', 'uludag', '2026-12-01T09:00', null)]);
    expect(y.bursa.ilceler.gemlik.mahalleler.ata).toBe('Ata');
  });
});

describe('mahalle filtresi', () => {
  it('köy, mevki ve tesis adlarını ayıklar', () => {
    expect(mahalleTemizle('Bayırlı Köyü Merkez Mevkii')).toBe('Bayırlı');
    expect(mahalleTemizle('KONAKLI KY.')).toBe('Konaklı');
    expect(mahalleTemizle('Baz İstasyonu Ötr')).toBe('');
    expect(mahalleTemizle('Solakoğlu Kum Ocağı')).toBe('');
    expect(mahalleTemizle('Özel Tr')).toBe('');
    expect(mahalleTemizle('Aktaş Madencilik')).toBe('');
    expect(mahalleTemizle('Cumhuriyet (Yeşilyurt)')).toBe('Cumhuriyet (Yeşilyurt)');
    expect(mahalleTemizle('600 EVLER')).toBe('600 Evler');
  });
});

import { de } from '../src/lib/metin.js';
describe('bulunma eki', () => {
  it('ünlü uyumu ve sertleşme', () => {
    expect(de('Bursa')).toBe("Bursa'da");
    expect(de('Kars')).toBe("Kars'ta");
    expect(de('Rize')).toBe("Rize'de");
    expect(de('Elazığ')).toBe("Elazığ'da");
    expect(de('Sanayi')).toBe("Sanayi'de");
    expect(de('Osman Kavuncu')).toBe("Osman Kavuncu'da");
    expect(de('Akçaabat')).toBe("Akçaabat'ta");
    expect(de('600 Evler')).toBe("600 Evler'de");
  });
});

describe('birleştirme — mükerrer', () => {
  const simdi = new Date('2026-11-29T09:00:00Z');
  const k = (id, kaynak, baslangic, mah = ['Ata']) => ({ id, kaynak, il: 'Bursa', ilce: 'Gemlik', mahalleler: mah, baslangic, bitis: baslangic.slice(0, 11) + '17:00', neden: 'Bakım', tur: 'planli' });
  it('kimlik biçimi değişse de geçmiş kaydı çoğaltmaz', () => {
    const eski = [k('eski-id', 'firat', '2026-11-20T09:00')];
    const sonuc = birlestir(eski, { firat: [k('yeni-id', 'firat', '2026-11-20T09:00')] }, simdi);
    expect(sonuc.map((x) => x.id)).toEqual(['yeni-id']);
  });
  it('aynı içerikli farklı numaralı kayıtları teke indirir', () => {
    const sonuc = birlestir([], { aras: [k('a1', 'aras', '2026-12-01T09:00'), k('a2', 'aras', '2026-12-01T09:00')] }, simdi);
    expect(sonuc).toHaveLength(1);
  });
});
