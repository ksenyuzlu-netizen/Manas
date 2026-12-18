import * as THREE from 'three';
import { efekt } from './efektler';
import { sahneKur } from './sahne';
import { Gosterge } from './gosterge';
import { surumKontrol } from './surum';
import { Kontrol } from './kontrol';
import { Oyuncu } from './oyuncu';
import { Kayitci, yeniKayit, type Kayit } from './kayit';
import { anahtarBolumu, ayarGorunumuYenile, ayarSatiri, inceAyarBolumu } from './ayarlar';
import { sesHazirla } from './ses';
import { Hud } from './hud';
import { zorluk, zorlukSor } from './zorluk';
import { Menu } from './menu';
import { uyariOklari } from './uyariOklari';
import { bolumSec } from './bolumler/bolum';
import { DENEME_BOLUMU } from './bolumler/0-deneme/deneme';
import { SaribelBolumu } from './bolumler/4-saribel/saribel';
import { saribelSahneKur } from './bolumler/4-saribel/sahne';
import { bolumBolumu } from './gosterge';
import { PARCA2_SINIRI } from './bolumler/4-saribel/harita';
import * as saatModulu from './oyunSaati';
import { oyunSaati, duraklat, surdur, menuDuraklatti } from './oyunSaati';

// Kart 22: açılış ölçümü. Bütün yükleyiciler (GLTF, doku, HDR) varsayılan yükleme yöneticisini kullanır;
// bekleyen dosya kalmayınca onLoad gelir (sonradan yüklenenler, ör. Malgun, "son"u günceller).
const acilis = { ilk: null as number | null, son: null as number | null, dosya: 0 };
THREE.DefaultLoadingManager.onLoad = () => { const t = performance.now(); acilis.ilk ??= t; acilis.son = t; };
THREE.DefaultLoadingManager.onProgress = (_u, yuklenen) => { acilis.dosya = Math.max(acilis.dosya, yuklenen); };

const tuval = document.getElementById('tuval') as HTMLCanvasElement;
const ipucu = document.getElementById('ipucu') as HTMLDivElement;

// Ana ekrandan (tam ekran) açılmadıysa ipucu göster.
const tamEkran =
  window.matchMedia('(display-mode: fullscreen)').matches ||
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
ipucu.hidden = tamEkran;
// Denetim: ipucu tuşları ve uyarıları örtmesin; birkaç saniye sonra kaybolur.
if (!tamEkran) setTimeout(() => { ipucu.style.opacity = '0'; setTimeout(() => (ipucu.hidden = true), 700); }, 7000);

const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft bu sürümde kaldırıldı; ilk karede PCF'ye dönüp gölgelendiricileri yeniden derletiyordu (takılma)
renderer.toneMapping = THREE.ACESFilmicToneMapping;

// Kart 17: bölüm seçimi (adres ?bolum=saribel ya da saklanan seçim; varsayılan deneme alanı). Bir anda tek bölüm yüklü.
const bolumKimlik = bolumSec();
const saribel = bolumKimlik === 'saribel' ? new SaribelBolumu() : null;
const sbSahne = saribel ? saribelSahneKur() : null;
const { scene, manas, engeller, carpismalar, otlar, gunes } = sbSahne ?? sahneKur();
const gunesOfset = sbSahne ? sbSahne.gunesOfset : new THREE.Vector3(10, 14, 6);
const kamera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);

function boyutla(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.updateProjectionMatrix();
}
window.addEventListener('resize', boyutla);
boyutla();

surumKontrol(__SURUM__);
const gosterge = new Gosterge(renderer, scene, `sürüm ${__SURUM__} · ${__TARIH__}`);
gosterge.acilisBilgisi = () => acilis.ilk === null
  ? `modeller yükleniyor (${acilis.dosya} dosya)`
  : `bütün modeller ${Math.round(acilis.ilk).toLocaleString('tr-TR')} ms${acilis.son !== acilis.ilk ? ` (sonradan yüklenen son ${Math.round(acilis.son ?? 0).toLocaleString('tr-TR')} ms)` : ''} · ${acilis.dosya} dosya`;
gosterge.golgeUygula = (acik) => { gunes.castShadow = acik; }; // Kart 22: gölge deneme düğmesi (ışık durumu değişir, malzemeler yeniden kurulur)

const kontrol = new Kontrol();
const oyuncu = new Oyuncu(manas, kamera, scene, engeller, carpismalar, otlar, saribel ?? DENEME_BOLUMU);
if (sbSahne && saribel) { sbSahne.ortamKur(renderer); saribel.sahneBagla(sbSahne, kontrol); } // Kart 18: parçalar ve ara sahne

// 7.8: zorluk; ilk açılışta yalnız zorluk sorulur (Kart 23, #113). Sonra ⏸ menüsünden değişir.
zorlukSor();

// Kart 23: geliştirici paneli Sahne sekmesi: bölüm, düşman getir, patronlar, Kut/can, dövüş modu ve kukla (yazılar aynı).
gosterge.sekmeyeEkle('sahne', bolumBolumu(bolumKimlik)); // Kart 17
gosterge.sekmeyeEkle('sahne', anahtarBolumu('Düşman getir', [
  { ad: 'Yağmacıları yeniden getir', eylem: () => { for (const y of oyuncu.yagmacilar) y.sifirla(); } },
  { ad: 'Kurtları yeniden getir', eylem: () => oyuncu.suru.sifirla() },
  { ad: 'Kalkanlıyı yeniden getir', eylem: () => { for (const k of oyuncu.kalkanlilar) k.sifirla(); } },
  { ad: 'Okçu ve tüfekçiyi yeniden getir', eylem: () => { for (const u of oyuncu.uzakcilar) u.sifirla(); } },
  { ad: 'Gözcüleri yeniden getir', eylem: () => { for (const g of oyuncu.gozculer) g.sifirla(); } },
]));
gosterge.sekmeyeEkle('sahne', anahtarBolumu('Malgun', [
  { ad: 'Malgun\'u yeniden getir', eylem: () => { oyuncu.malgun?.sifirla(); for (const y of oyuncu.malgunKorumalari) y.sifirla(); } },
  { ad: 'Malgun: aşama 2\'ye geç', eylem: () => oyuncu.malgun?.asamayaGec(2) },
  { ad: 'Malgun: aşama 3\'e geç', eylem: () => oyuncu.malgun?.asamayaGec(3) },
  { ad: 'Malgun arenasına git', eylem: () => oyuncu.konumKoy({ x: -30, z: 16, yon: 0 }) },
]));
gosterge.sekmeyeEkle('sahne', anahtarBolumu('Kocacaş', [
  { ad: 'Kocacaş\'ı yeniden getir', eylem: () => oyuncu.kocacas?.sifirla() },
  { ad: 'Kocacaş: aşama 3\'e geç', eylem: () => oyuncu.kocacas?.asamayaGec(3) },
  { ad: 'Kocacaş arenasına git', eylem: () => oyuncu.konumKoy({ x: 25, z: 18, yon: 0 }) },
]));
gosterge.sekmeyeEkle('sahne', anahtarBolumu('Albarstı', [
  { ad: 'Albarstı\'yı yeniden getir', eylem: () => oyuncu.albarsti?.sifirla() },
  { ad: 'Albarstı: aşama 2\'ye geç', eylem: () => oyuncu.albarsti?.asamayaGec(2) },
  { ad: 'Albarstı geçidine git', eylem: () => oyuncu.konumKoy({ x: -5, z: 44, yon: 0 }) },
]));
gosterge.sekmeyeEkle('sahne', anahtarBolumu('Oyuncu', [
  { ad: 'Kut\'u doldur', eylem: () => { oyuncu.savas.kut = oyuncu.savas.kutEn; } },
  { ad: 'Canı doldur', eylem: () => oyuncu.savunma.yenile() },
  { ad: 'Dövüş modu', al: () => oyuncu.dovus, koy: (a) => (oyuncu.dovus = a) },
  { ad: 'Saldıran kukla', al: () => oyuncu.savunma.acik, koy: (a) => (oyuncu.savunma.acik = a) },
]));
// Kart 23: İnce ayar sekmesi (oyuncu menüsünde olmayan sürgüler). Zorluğun koyduğu üç sürgü zorluk değişince yenilenir.
gosterge.sekmeyeEkle('ince', inceAyarBolumu(['uyariSure', 'savusturPencere', 'supheHiz'], () => zorluk.uygula()));
zorluk.dinle(() => ayarGorunumuYenile());
const hud = new Hud(oyuncu.savunma, oyuncu.savas, () => oyuncu.kirkCilten(), () => oyuncu.cilten.kilitli);
if (saribel) saribel.yerYazisi = (m) => hud.yerYazisi(m); // Kart 19: kontrastlı yer yazısı
gosterge.ekSatirlar = () => [oyuncu.durumSatiri(), oyuncu.savas.durumSatiri(manas.position), oyuncu.savunma.durumSatiri(), oyuncu.hak.satir(), ...oyuncu.yagmacilar.map((y) => y.durumSatiri()), oyuncu.suru.satir(), ...oyuncu.suru.kurtlar.map((k) => k.durumSatiri()), `Gizlenme: ${oyuncu.gizli ? 'otta, eğik' : 'açıkta'}`, ...oyuncu.gozculer.map((g) => g.durumSatiri()), ...oyuncu.kalkanlilar.map((k) => k.durumSatiri()), ...oyuncu.uzakcilar.map((u) => u.durumSatiri()), oyuncu.malgun?.durumSatiri() ?? '', oyuncu.kocacas?.durumSatiri() ?? '', oyuncu.albarsti?.durumSatiri() ?? '', oyuncu.cilten.durum(), oyuncu.almambet.durumSatiri(), zorluk.satir(), ayarSatiri(), saribel?.satir() ?? ''];
sesHazirla();
const saat = new THREE.Clock();

// Kayıt (Adım 6.5): açılışta yükle; arka plana geçince ve kapanırken kaydet.
const kayitci = new Kayitci();
let kayit: Kayit = yeniKayit();
let oturumBasi = oyunSaati(); // Kart 23: oynama süresi oyun saatiyle (menüde ve arka planda sayılmaz)
void (async () => {
  kayit = await kayitci.yukle();
  if (saribel) {
    // Kart 17: Sarı-Bel son kayıt noktasından başlar (K1/K2); gizli yerler hatırlanır.
    const kn = kayit.saribel.kayitNoktasi;
    saribel.kayitNoktasi = kn === 'K2' || kn === 'K3' ? kn : 'K1'; // Kart 19: K3
    saribel.tamam = !!kayit.saribel.tamam;
    saribel.buluntular = [...kayit.saribel.buluntular];
    saribel.gorulen = [...(kayit.saribel.gorulen ?? [])];
    saribel.piriltiKoy();
    oyuncu.yenidenBasla();
  } else oyuncu.konumKoy(kayit.deneme);
  await kayitci.izinIste();
})();

function kaydet(): void {
  if (saribel) {
    kayit.saribel = { kayitNoktasi: saribel.kayitNoktasi, buluntular: [...saribel.buluntular], gorulen: [...saribel.gorulen], tamam: saribel.tamam };
    // Kart 19: Malgun yenilince Kırk Çilten yetenek olarak kayda girer.
    if (saribel.tamam && !kayit.yetenekler.includes('kirk-cilten')) kayit.yetenekler.push('kirk-cilten');
  }
  else kayit.deneme = oyuncu.konumAl();
  const simdi = oyunSaati();
  kayit.ayarlar.zorluk = zorluk.adi;
  kayit.oynamaSn += Math.round((simdi - oturumBasi) / 1000);
  oturumBasi = simdi;
  void kayitci.kaydet(kayit);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) kaydet(); });
window.addEventListener('pagehide', kaydet);

if (saribel) saribel.kaydetIste = kaydet;
// Kart 22: rapor için her saniyenin yeri. Parça oyuncunun x'inden: Parça 2 x > 46'da (harita.ts), Parça 3 J'nin doğusunda (x > 146).
gosterge.yerBilgisi = () => {
  if (!saribel) return { bolum: 'deneme', parca: '-', kayit: '-' };
  const x = manas.position.x;
  return { bolum: 'saribel', parca: x > 146 ? 'P3' : x > PARCA2_SINIRI.x ? 'P2' : 'P1', kayit: saribel.kayitNoktasi };
};
gosterge.kayitSatiri = () => {
  const zaman = kayitci.sonKayit ? new Date(kayitci.sonKayit).toLocaleTimeString('tr-TR') : 'henüz yok';
  const k = oyuncu.konumAl();
  const hata = kayitci.sonHata ? ` · HATA: ${kayitci.sonHata}` : '';
  return `son ${zaman} · açılan: ${kayitci.kaynak} · silme izni: ${kayitci.silmeIzni} · konum ${k.x.toFixed(1)}, ${k.z.toFixed(1)} · oynama ${Math.floor(kayit.oynamaSn / 60)} dk${hata}`;
};
function yeniOyun(): void {
  void (async () => {
    await kayitci.sifirla();
    kayit = yeniKayit();
    if (saribel) { saribel.kayitNoktasi = 'K1'; saribel.buluntular = []; saribel.gorulen = []; saribel.tamam = false; saribel.piriltiKoy(); }
    oyuncu.yenidenBasla();
    oturumBasi = oyunSaati();
  })();
}

// Kart 23: oyuncu menüsü (sol üst ⏸). Açıkken oyun durur; açılış ve kapanışta saatin birikmiş süresi boşa çekilir.
const menu = new Menu({ kontrol, yeniOyun, surum: `sürüm ${__SURUM__} · ${__TARIH__}`, degisti: () => { saat.getDelta(); } });

function dongu(): void {
  const dt = Math.min(saat.getDelta(), 0.1);
  // Kart 23: oyuncu menüsü açıkken oyun durur; sahne son karede donmuş çizilir.
  const durgun = menuDuraklatti();
  if (!durgun) {
    oyuncu.guncelle(dt, kontrol);
    hud.guncelle();
  }
  gunes.target.position.copy(manas.position);
  gunes.position.copy(manas.position).add(gunesOfset); // Kart 17: yükseltide de oyuncuyu izler (deneme alanında y = 14, aynı)

  if (!durgun) efekt.guncelle(dt, kamera, renderer); // Kart 15: efekt düzeni
  uyariOklari.ciz(kamera);
  gosterge.kareBasi();
  renderer.render(scene, kamera);
  gosterge.kareSonu();

  if (oyuncu.bekleyenDokunus.length) {
    const simdi = oyunSaati(); // tuş anları oyun saatinde (Kontrol çevirir); duraklama yokken gerçek süreyle aynı
    for (const an of oyuncu.bekleyenDokunus) gosterge.dokunus(simdi - an);
    oyuncu.bekleyenDokunus = [];
  }
}

// Takılma düzeltmesi: gizli nesnelerin (Çilten, buz, kar, duman...) gölgelendiricileri ilk göründükleri
// savaş anında derlenmesin; açılışta hepsini bir kez görünür yapıp önceden derle.
{
  const gizliler: THREE.Object3D[] = [];
  scene.traverse((o) => { if (!o.visible) { gizliler.push(o); o.visible = true; } });
  renderer.compile(scene, kamera);
  for (const o of gizliler) o.visible = false;
}
renderer.setAnimationLoop(dongu);

// Arka plana geçince dur, pil harcama.
document.addEventListener('visibilitychange', () => {
  // Kart 23: arka plandayken oyun saati durur (dönünce bekleyen darbe kendiliğinden inmez).
  if (document.hidden) { duraklat('arka'); kontrol.girdileriBirak(); } else surdur('arka'); // basılı kalan tuş süresi şişmesin (savaş tasarımcısı)
  renderer.setAnimationLoop(document.hidden ? null : dongu);
  saat.getDelta();
  if (!document.hidden) gosterge.devam();
});

// Yalnız geliştirme sunucusunda: denemeler için oyun nesnesine erişim (yayın sürümüne girmez).
if (import.meta.env.DEV) { (window as unknown as { bolum: unknown }).bolum = saribel; (window as unknown as { kontrol: unknown }).kontrol = kontrol; (window as unknown as { oyun: unknown }).oyun = oyuncu; (window as unknown as { cizer: unknown }).cizer = renderer; (window as unknown as { efekt: unknown }).efekt = efekt; (window as unknown as { hud: unknown }).hud = hud; (window as unknown as { __saat: unknown }).__saat = saatModulu; (window as unknown as { __menu: unknown }).__menu = menu; }
