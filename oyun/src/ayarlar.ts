// Adım 7.1–7.2: hareket, kamera ve vuruş hissi için ayar sürgüleri (Karar #44, #45).
// Oyuncu telefonda ayarlar, beğenilen değerler sonra sabitlenir. Değerler cihazda saklanır.

export interface AyarTanimi {
  ad: string;
  min: number;
  max: number;
  adim: number;
  varsayilan: number;
  birim: string;
}

export const AYAR_TANIMLARI = {
  yurume: { ad: 'Yürüme hızı', min: 0.5, max: 4, adim: 0.1, varsayilan: 2, birim: 'm/sn' },
  kosma: { ad: 'Koşma hızı', min: 3, max: 9, adim: 0.1, varsayilan: 5.5, birim: 'm/sn' },
  kosmaEsik: { ad: 'Koşmaya geçiş (joystick)', min: 0.4, max: 0.95, adim: 0.05, varsayilan: 0.65, birim: '' },
  hizlanma: { ad: 'Tam hıza çıkış', min: 0, max: 0.6, adim: 0.01, varsayilan: 0.15, birim: 'sn' },
  durma: { ad: 'Durma', min: 0, max: 0.6, adim: 0.01, varsayilan: 0.1, birim: 'sn' },
  donus: { ad: 'Dönüş hızı', min: 3, max: 25, adim: 1, varsayilan: 12, birim: '' },
  kosmaDonus: { ad: 'Koşarken dönüş payı', min: 0.2, max: 1, adim: 0.05, varsayilan: 0.6, birim: '×' },
  kamUzak: { ad: 'Kamera uzaklığı (keşif)', min: 2.5, max: 9, adim: 0.1, varsayilan: 4.5, birim: 'm' },
  kamDovus: { ad: 'Kamera uzaklığı (dövüş)', min: 4, max: 14, adim: 0.1, varsayilan: 7.5, birim: 'm' },
  kamGecis: { ad: 'Kamera geçiş süresi', min: 0.2, max: 1.5, adim: 0.05, varsayilan: 0.7, birim: 'sn' },
  kamYumusak: { ad: 'Kamera takip yumuşaklığı', min: 0, max: 0.4, adim: 0.01, varsayilan: 0.1, birim: 'sn' },
  kamHassas: { ad: 'Kamera sürükleme hassasiyeti', min: 0.3, max: 2, adim: 0.05, varsayilan: 1, birim: '×' },
  fov: { ad: 'Görüş açısı', min: 40, max: 80, adim: 1, varsayilan: 55, birim: '°' },
  // Adım 7.2 (Karar #45)
  donmaHafif: { ad: 'Donma: hafif vuruş', min: 0, max: 0.2, adim: 0.01, varsayilan: 0.05, birim: 'sn' },
  donmaAgir: { ad: 'Donma: ağır vuruş', min: 0, max: 0.3, adim: 0.01, varsayilan: 0.12, birim: 'sn' },
  donmaSon: { ad: 'Donma: zincirin son vuruşu', min: 0, max: 0.3, adim: 0.01, varsayilan: 0.15, birim: 'sn' },
  sarsinti: { ad: 'Ekran sarsıntısı', min: 0, max: 100, adim: 5, varsayilan: 60, birim: '' },
  tampon: { ad: 'Erken basma hafızası', min: 0, max: 0.4, adim: 0.02, varsayilan: 0.2, birim: 'sn' },
  agirEsik: { ad: 'Ağır vuruş için basılı tutma', min: 0.1, max: 0.5, adim: 0.02, varsayilan: 0.2, birim: 'sn' },
  // Adım 7.3 (Karar #47)
  savusturPencere: { ad: 'Savuşturma penceresi', min: 0.1, max: 0.5, adim: 0.01, varsayilan: 0.25, birim: 'sn' },
  adimDokunulmaz: { ad: 'Yana adım dokunulmazlığı', min: 0.1, max: 0.6, adim: 0.02, varsayilan: 0.3, birim: 'sn' },
  yuvarlanmaDokunulmaz: { ad: 'Yuvarlanma dokunulmazlığı', min: 0.1, max: 0.8, adim: 0.02, varsayilan: 0.4, birim: 'sn' },
  ciftDokunma: { ad: 'Çift dokunma aralığı', min: 0.15, max: 0.5, adim: 0.01, varsayilan: 0.3, birim: 'sn' },
  uyariSure: { ad: 'Uyarı → darbe süresi', min: 0.3, max: 1.2, adim: 0.05, varsayilan: 0.7, birim: 'sn' },
  // Adım 7.4a (Karar #48)
  hasarHafif: { ad: 'Hafif vuruş hasarı (ağır ×2,5)', min: 2, max: 40, adim: 1, varsayilan: 10, birim: '' },
  yagmaciCan: { ad: 'Yağmacı canı', min: 10, max: 200, adim: 5, varsayilan: 60, birim: '' },
  yagmaciDenge: { ad: 'Yağmacı dengesi', min: 10, max: 120, adim: 5, varsayilan: 40, birim: '' },
  yagmaciHasar: { ad: 'Yağmacı vuruş hasarı', min: 0, max: 50, adim: 1, varsayilan: 12, birim: '' },
  // Adım 7.5a (Karar #49)
  kurtCan: { ad: 'Kurt canı', min: 10, max: 120, adim: 5, varsayilan: 30, birim: '' },
  onderCan: { ad: 'Boz önder canı', min: 20, max: 200, adim: 5, varsayilan: 80, birim: '' },
  kurtHasar: { ad: 'Kurt ısırık hasarı (önder sıçraması ×2)', min: 0, max: 40, adim: 1, varsayilan: 9, birim: '' },
  // Adım 7.5b (Karar #50)
  gozcuMenzil: { ad: 'Gözcü görüş uzaklığı', min: 6, max: 30, adim: 1, varsayilan: 14, birim: ' m' },
  supheHiz: { ad: 'Şüphe dolma hızı', min: 0.2, max: 3, adim: 0.1, varsayilan: 1, birim: '×' },
  boruMenzil: { ad: 'Boru sesinin ulaştığı yer', min: 5, max: 40, adim: 1, varsayilan: 15, birim: ' m' },
  // Karar #52: korunma göstergesi
  korunmaYuk: { ad: 'Her karşılamada korunma göstergesi', min: 0.1, max: 1, adim: 0.05, varsayilan: 0.3, birim: '' },
  sersem: { ad: 'Korunma kırılınca sersemleme', min: 0.3, max: 2.5, adim: 0.1, varsayilan: 1, birim: ' sn' },
  // Adım 7.5d (Karar #53)
  okHiz: { ad: 'Ok hızı', min: 8, max: 45, adim: 1, varsayilan: 22, birim: ' m/sn' },
  tufekHasar: { ad: 'Tüfek hasarı', min: 0, max: 60, adim: 1, varsayilan: 25, birim: '' },
  tufekDoldurma: { ad: 'Tüfek doldurma süresi', min: 1, max: 10, adim: 0.5, varsayilan: 4, birim: ' sn' },
  ses: { ad: 'Ses', min: 0, max: 1, adim: 0.05, varsayilan: 0.8, birim: '' },
  // Kart 15: efekt yoğunluğu (teknik sanatçı): parçacık sayısını ve doğum sıklığını çarpar; 0 = efekt yok.
  efektYogunluk: { ad: 'Efekt yoğunluğu', min: 0, max: 1, adim: 0.25, varsayilan: 1, birim: '×' },
  // Kart 23: oyuncunun tek kamera uzaklığı sürgüsü; keşif ve dövüş uzaklığını birlikte çarpar (varsayılan 1: değişiklik yok).
  kamCarpan: { ad: 'Kamera uzaklığı çarpanı', min: 0.8, max: 1.3, adim: 0.05, varsayilan: 1, birim: '×' },
} satisfies Record<string, AyarTanimi>;

export type AyarAdi = keyof typeof AYAR_TANIMLARI;
export type Ayarlar = Record<AyarAdi, number>;

const ANAHTAR = 'kokcal.ince.1';
const ADLAR = Object.keys(AYAR_TANIMLARI) as AyarAdi[];

function varsayilanlar(): Ayarlar {
  const a = {} as Ayarlar;
  for (const k of ADLAR) a[k] = AYAR_TANIMLARI[k].varsayilan;
  return a;
}

export const ayar: Ayarlar = varsayilanlar();

function yukle(): void {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return;
    const v = JSON.parse(ham) as Partial<Record<string, unknown>>;
    for (const k of ADLAR) {
      const d = v[k];
      const t = AYAR_TANIMLARI[k];
      if (typeof d === 'number' && Number.isFinite(d)) ayar[k] = Math.min(t.max, Math.max(t.min, d));
    }
  } catch {
    /* bozuksa varsayılanlar kalır */
  }
}
yukle();

function sakla(): void {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(ayar));
  } catch {
    /* saklanamazsa oturum boyunca geçerli */
  }
}

function yaz(k: AyarAdi): string {
  const t = AYAR_TANIMLARI[k];
  const ondalik = t.adim < 0.1 ? 2 : t.adim < 1 ? 1 : 0;
  return `${ayar[k].toFixed(ondalik)}${t.birim ? ' ' + t.birim : ''}`;
}

/** Rapor için tek satır. */
export function ayarSatiri(): string {
  return 'Ayarlar: ' + ADLAR.map((k) => `${k}=${ayar[k]}`).join(' ');
}

// ---------------------------------------------------------------- Kart 23: menü ve panel sürgüleri
/** Bir ayar değişince (menüde, panelde ya da zorlukla) bütün sürgü görüntüleri yenilenir. */
const yenileyiciler: (() => void)[] = [];
export function ayarGorunumuYenile(): void {
  for (const f of yenileyiciler) f();
}

/** Belirtilen ayarları varsayılana döndürür ve saklar. */
export function varsayilanaDondur(adlar: readonly AyarAdi[]): void {
  for (const k of adlar) ayar[k] = AYAR_TANIMLARI[k].varsayilan;
  sakla();
  ayarGorunumuYenile();
}

/** Oyuncu menüsündeki ayarlar (sekme başına). Gerisi geliştirici panelindeki İnce ayar sekmesinde. */
export const OYUNCU_AYARLARI = {
  oyun: ['ses'],
  goruntu: ['sarsinti', 'efektYogunluk', 'fov'],
  kontrol: ['kamHassas', 'kamCarpan'],
} as const satisfies Record<string, readonly AyarAdi[]>;
const OYUNCU_ADLARI = new Set<AyarAdi>(Object.values(OYUNCU_AYARLARI).flat());

const yuzde = (v: number) => `%${Math.round(v * 100)}`;
/** Oyuncuya dostça biçim (saklanan değer aynı kalır). */
const OYUNCU_BICIM: Partial<Record<AyarAdi, { ad: string; aciklama: string; yaz: (v: number) => string; uclar?: [string, string] }>> = {
  ses: { ad: 'Ses düzeyi', aciklama: 'Savuruş ve vuruş seslerinin yüksekliği.', yaz: yuzde },
  sarsinti: { ad: 'Ekran sarsıntısı', aciklama: 'Vuruşlarda ekranın sarsılması. Başın dönüyorsa kıs.', yaz: (v) => `%${Math.round(v)}` },
  efektYogunluk: { ad: 'Efekt yoğunluğu', aciklama: 'Toz, kıvılcım ve duman miktarı. Azaltmak pili korur.', yaz: (v) => ['Kapalı', 'Az', 'Orta', 'Çok', 'Tam'][Math.round(v * 4)] ?? yuzde(v) },
  fov: { ad: 'Görüş açısı', aciklama: 'Ekrana sığan alan. Genişledikçe her şey küçük görünür.', yaz: (v) => `${Math.round(v)}°` },
  kamHassas: { ad: 'Kamera hassasiyeti', aciklama: 'Sağ tarafı sürükleyince kameranın ne kadar hızlı döndüğü.', yaz: yuzde },
  kamCarpan: { ad: 'Kamera uzaklığı', aciklama: 'Kameranın Manas\u2019a uzaklığı; gezerken de dövüşte de.', yaz: (v) => (v < 0.975 ? 'Yakın' : v > 1.025 ? 'Uzak' : 'Orta') + ` (${yuzde(v)})`, uclar: ['Yakın', 'Uzak'] },
};

/** Oyuncu menüsü için bir ayar satırı: büyük yazılı ad, değer, sürgü ve 'ne işe yarar' satırı. */
export function oyuncuSurgusu(k: AyarAdi): HTMLElement {
  const t = AYAR_TANIMLARI[k];
  const b = OYUNCU_BICIM[k] ?? { ad: t.ad, aciklama: '', yaz: () => yaz(k) };
  const satir = document.createElement('div');
  satir.className = 'm-ayar';
  satir.dataset.ayar = k;
  const ust = document.createElement('label');
  ust.className = 'm-etiket';
  const ad = document.createElement('span');
  ad.textContent = b.ad;
  const deger = document.createElement('b');
  ust.append(ad, deger);
  const girdi = document.createElement('input');
  Object.assign(girdi, { type: 'range', min: String(t.min), max: String(t.max), step: String(t.adim) });
  girdi.setAttribute('aria-label', b.ad);
  const aciklama = document.createElement('p');
  aciklama.className = 'm-aciklama';
  aciklama.textContent = b.aciklama;
  const goster = () => { girdi.value = String(ayar[k]); deger.textContent = b.yaz(ayar[k]); };
  girdi.addEventListener('input', () => { ayar[k] = Number(girdi.value); deger.textContent = b.yaz(ayar[k]); sakla(); });
  yenileyiciler.push(goster);
  goster();
  if (b.uclar) {
    const uc = document.createElement('div');
    uc.className = 'm-uclar';
    uc.innerHTML = `<span>${b.uclar[0]}</span><span>${b.uclar[1]}</span>`;
    satir.append(ust, girdi, uc, aciklama);
  } else satir.append(ust, girdi, aciklama);
  return satir;
}

/** İnce ayar gruplarının başlıkları (geliştirici paneli). Listede olmayan anahtar 'Diğer'e düşer. */
const INCE_GRUPLAR: [string, AyarAdi[]][] = [
  ['Hareket', ['yurume', 'kosma', 'kosmaEsik', 'hizlanma', 'durma', 'donus', 'kosmaDonus']],
  ['Kamera', ['kamUzak', 'kamDovus', 'kamGecis', 'kamYumusak']],
  ['Vuruş hissi', ['donmaHafif', 'donmaAgir', 'donmaSon', 'tampon', 'agirEsik', 'hasarHafif']],
  ['Savunma', ['savusturPencere', 'adimDokunulmaz', 'yuvarlanmaDokunulmaz', 'ciftDokunma', 'uyariSure', 'korunmaYuk', 'sersem']],
  ['Yağmacı', ['yagmaciCan', 'yagmaciDenge', 'yagmaciHasar']],
  ['Kurt', ['kurtCan', 'onderCan', 'kurtHasar']],
  ['Gözcü', ['gozcuMenzil', 'supheHiz', 'boruMenzil']],
  ['Okçu ve tüfekçi', ['okHiz', 'tufekHasar', 'tufekDoldurma']],
];
/** Geliştirici panelindeki İnce ayar sürgüleri (oyuncu menüsündekiler hariç). */
export const INCE_ADLARI: AyarAdi[] = ADLAR.filter((k) => !OYUNCU_ADLARI.has(k));

/**
 * Geliştirici paneli İnce ayar sekmesi: oyuncu menüsünde olmayan sürgüler, kapalı gruplar hâlinde.
 * zorlukBelirler: zorluğun her açılışta koyduğu sürgüler (yanlarında not). sifirlaSonra: sıfırlamadan sonra (zorluğu yeniden uygular).
 */
export function inceAyarBolumu(zorlukBelirler: readonly AyarAdi[], sifirlaSonra: () => void): HTMLElement {
  const kap = document.createElement('div');
  const gruplar = [...INCE_GRUPLAR];
  const gruplu = new Set(gruplar.flatMap(([, a]) => a));
  const kalan = INCE_ADLARI.filter((k) => !gruplu.has(k));
  if (kalan.length) gruplar.push(['Diğer', kalan]);
  for (const [baslik, adlar] of gruplar) {
    const bolum = document.createElement('details');
    bolum.innerHTML = `<summary>${baslik}</summary>`;
    for (const k of adlar) {
      if (!INCE_ADLARI.includes(k)) continue;
      const t = AYAR_TANIMLARI[k];
      const etiket = document.createElement('label');
      etiket.dataset.ayar = k;
      const deger = document.createElement('b');
      const girdi = document.createElement('input');
      Object.assign(girdi, { type: 'range', min: String(t.min), max: String(t.max), step: String(t.adim) });
      etiket.append(`${t.ad}${zorlukBelirler.includes(k) ? ' (zorluk belirler)' : ''}: `, deger, girdi);
      const goster = () => { girdi.value = String(ayar[k]); deger.textContent = yaz(k); };
      girdi.addEventListener('input', () => { ayar[k] = Number(girdi.value); deger.textContent = yaz(k); sakla(); });
      yenileyiciler.push(goster);
      goster();
      bolum.appendChild(etiket);
    }
    kap.appendChild(bolum);
  }
  const d = document.createElement('div');
  d.className = 'dugmeler';
  const sifir = document.createElement('button');
  sifir.id = 'incesifir';
  sifir.textContent = 'İnce ayarları sıfırla';
  sifir.addEventListener('click', () => { varsayilanaDondur(INCE_ADLARI); sifirlaSonra(); ayarGorunumuYenile(); });
  d.append(sifir);
  kap.appendChild(d);
  return kap;
}

/** Geliştirici paneli Sahne sekmesi düğmeleri (dövüş modu, kukla, düşman getir, patronlar...). Hiçbiri paneli kapatmaz. */
export interface Anahtar { ad: string; al?: () => boolean; koy?: (a: boolean) => void; eylem?: () => void }

export function anahtarBolumu(baslik: string, anahtarlar: Anahtar[]): HTMLElement {
  const bolum = document.createElement('div');
  bolum.className = 'p-grup';
  if (baslik) bolum.innerHTML = `<h4>${baslik}</h4>`;
  const dugmeler = document.createElement('div');
  dugmeler.className = 'dugmeler sarar';
  for (const a of anahtarlar) {
    const d = document.createElement('button');
    let isaret: ReturnType<typeof setTimeout> | null = null;
    const yaz = () => (d.textContent = (a.al ? `${a.ad}: ${a.al() ? 'AÇIK' : 'kapalı'}` : a.ad) + (isaret ? ' ✓' : ''));
    d.addEventListener('click', () => {
      if (a.eylem) a.eylem();
      else if (a.al && a.koy) a.koy(!a.al());
      // Dokunulduğu görünsün: 1,5 sn ✓.
      if (isaret) clearTimeout(isaret);
      isaret = setTimeout(() => { isaret = null; yaz(); }, 1500);
      yaz();
    });
    yaz();
    dugmeler.append(d);
  }
  bolum.appendChild(dugmeler);
  return bolum;
}
