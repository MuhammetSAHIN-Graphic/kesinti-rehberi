// Verisi otomatik alınamayan illerin elektrik dağıtım şirketleri (rehber sayfaları için).
// Planlı kesinti duyuruları bu şirketlerin sitelerinde yayımlanır.
export const DAGITIM = {
  bedas: { ad: 'BEDAŞ (Boğaziçi Elektrik Dağıtım)', site: 'https://www.bedas.com.tr' },
  ayedas: { ad: 'AYEDAŞ (İstanbul Anadolu Yakası Elektrik Dağıtım)', site: 'https://www.ayedas.com.tr' },
  baskent: { ad: 'Başkent EDAŞ', site: 'https://www.baskentedas.com.tr' },
  toroslar: { ad: 'Toroslar EDAŞ', site: 'https://www.toroslaredas.com.tr' },
  akdeniz: { ad: 'Akdeniz EDAŞ', site: 'https://www.akdenizedas.com.tr' },
  gediz: { ad: 'Gediz Elektrik Dağıtım', site: 'https://www.gdzelektrik.com.tr' },
  adm: { ad: 'ADM Elektrik Dağıtım', site: 'https://www.admelektrik.com.tr' },
  osmangazi: { ad: 'Osmangazi EDAŞ', site: 'https://www.osmangaziedas.com.tr' },
  trakya: { ad: 'Trakya EDAŞ (TREDAŞ)', site: 'https://www.tredas.com.tr' },
  camlibel: { ad: 'Çamlıbel EDAŞ', site: 'https://www.cedas.com.tr' },
  vangolu: { ad: 'Vangölü EDAŞ', site: 'https://www.vedas.com.tr' },
  meram: { ad: 'Meram EDAŞ', site: 'https://www.meramedas.com.tr' },
};

/** İl adı -> dağıtım şirketi kodları */
export const IL_DAGITIM = {
  İstanbul: ['bedas', 'ayedas'],
  Ankara: ['baskent'], Bartın: ['baskent'], Çankırı: ['baskent'], Karabük: ['baskent'], Kastamonu: ['baskent'], Kırıkkale: ['baskent'], Zonguldak: ['baskent'],
  Adana: ['toroslar'], Gaziantep: ['toroslar'], Hatay: ['toroslar'], Kilis: ['toroslar'], Mersin: ['toroslar'], Osmaniye: ['toroslar'],
  Antalya: ['akdeniz'], Burdur: ['akdeniz'], Isparta: ['akdeniz'],
  İzmir: ['gediz'], Manisa: ['gediz'],
  Aydın: ['adm'], Denizli: ['adm'], Muğla: ['adm'],
  Afyonkarahisar: ['osmangazi'], Bilecik: ['osmangazi'], Eskişehir: ['osmangazi'], Kütahya: ['osmangazi'], Uşak: ['osmangazi'],
  Edirne: ['trakya'], Kırklareli: ['trakya'], Tekirdağ: ['trakya'],
  Sivas: ['camlibel'], Tokat: ['camlibel'], Yozgat: ['camlibel'],
  Bitlis: ['vangolu'], Hakkari: ['vangolu'], Muş: ['vangolu'], Van: ['vangolu'],
  Aksaray: ['meram'], Karaman: ['meram'], Niğde: ['meram'],
};

export const ilDagitimlari = (ilAd) => (IL_DAGITIM[ilAd] ?? []).map((k) => DAGITIM[k]);
