import * as THREE from 'three';
import { ruzgar } from './supheOrtak';
import { zeminY } from './bolumler/zemin';
import { ayar } from './ayarlar';

// Kart 15: ortak efekt düzeni. Atlaslı (flipbook) ve kodla parçacıklar için tek havuz.
// Teknik sanatçı kararı: her şey açılışta ayrılır; oyun sırasında yeni nesne, malzeme, geometri ya da doku yaratılmaz.
// Tür başına tek çizim çağrısı (örnekli dörtgen ya da tek Points); canlı yokken nesne gizlenir (çağrı yok).
// Ekranda canlı parçacık ≤300 (kar ve rüzgâr tozu dahil): sınır tür kapasitesiyle konur, dolunca en eskinin üstüne yazılır.
// Sinematograf koşulları (Kart 06): toz çarpanı ≈#C9A56E, opaklık 0,55–0,7; alev toplamalı ×1,2–1,5; mipmap kapalı;
// depthWrite=false; gri dumanlara sıcak renk çarpanı. Atlaslar: Unity Labs, CC0 (assets/LISANSLAR.md), değiştirilmez.
// Rastgelelik kendi tohumuyla: oyunun (ve denemenin) tohumlu Math.random dizisi kaymasın.

export type EfektTuru = 'agirToz' | 'kacinmaToz' | 'yereVurmaToz' | 'kosuToz' | 'namluDuman' | 'kivilcim';

type AtlasAdi = 'tozPatlama' | 'tozBulut' | 'inceDuman' | 'kucukAlev' | 'dumanSutun' | 'kivilcim';

interface AtlasTanim { dosya: string | null; sutun: number; satir: number; kapasite: number; toplamali: boolean; sira: number; enBoy: number }

// enBoy: atlas karesinin en/boy oranı (1024×512 atlaslarda kare dar ve uzun).
const ATLASLAR: Record<AtlasAdi, AtlasTanim> = {
  dumanSutun: { dosya: 'efektler/duman-sutunu_20x4.webp', sutun: 20, satir: 4, kapasite: 12, toplamali: false, sira: 6, enBoy: (1024 / 20) / (512 / 4) },
  tozBulut: { dosya: 'efektler/toz-bulutu_8x8.webp', sutun: 8, satir: 8, kapasite: 24, toplamali: false, sira: 6, enBoy: 1 },
  tozPatlama: { dosya: 'efektler/toz-patlamasi_5x5.webp', sutun: 5, satir: 5, kapasite: 8, toplamali: false, sira: 6, enBoy: 1 },
  inceDuman: { dosya: 'efektler/ince-duman_8x8.webp', sutun: 8, satir: 8, kapasite: 8, toplamali: false, sira: 6, enBoy: 1 },
  kucukAlev: { dosya: 'efektler/kucuk-alev_15x4.webp', sutun: 15, satir: 4, kapasite: 12, toplamali: true, sira: 7, enBoy: (1024 / 15) / (512 / 4) },
  kivilcim: { dosya: null, sutun: 1, satir: 1, kapasite: 32, toplamali: true, sira: 8, enBoy: 1 },
};
// alev_16x4.webp: büyük yangın sahnesi için hazır (bölümlerde gelecek); kullanılmadığı için yüklenmez.

/** Renk çarpanı: sRGB onaltılı rengi doğrusala çevirip atlasın orta-gri dokusunu (≈0,2 doğrusal) o renge taşır. */
const rc = new THREE.Color(), rc2 = new THREE.Color();
function carpan(h: { renk: Float32Array }, i: number, hex: number, k: number): void {
  rc.setHex(hex); // ColorManagement açık: doğrusal değer
  h.renk[i * 3] = rc.r * k; h.renk[i * 3 + 1] = rc.g * k; h.renk[i * 3 + 2] = rc.b * k;
}

export const BUTCE = { toplam: 300, kar: 200, ruzgar: 40 } as const;

const VS = /* glsl */ `
attribute vec4 aKonum; // xyz, boy (m)
attribute vec4 aDurum; // kare, dönüş, en oranı, opaklık
attribute vec3 aRenk;
uniform vec2 uIzgara;
uniform float uKareSay;
uniform vec2 uPay; // yarım piksel içeri (komşu kare sızmasın)
varying vec2 vUv0;
varying vec2 vUv1;
varying float vKaris;
varying vec4 vRenk;
#include <fog_pars_vertex>
vec2 kareUv(float k, vec2 uv) {
  float sut = mod(k, uIzgara.x);
  float sat = floor(k / uIzgara.x);
  uv = clamp(uv, uPay, 1.0 - uPay);
  return vec2((sut + uv.x) / uIzgara.x, 1.0 - (sat + 1.0 - uv.y) / uIzgara.y);
}
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(aKonum.xyz, 1.0);
  float c = cos(aDurum.y), s = sin(aDurum.y);
  vec2 p = position.xy * vec2(aDurum.z, 1.0);
  mvPosition.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y) * aKonum.w;
  gl_Position = projectionMatrix * mvPosition;
  float k = floor(aDurum.x);
  vKaris = aDurum.x - k;
  vec2 uv = position.xy + 0.5;
  vUv0 = kareUv(mod(k, uKareSay), uv);
  vUv1 = kareUv(mod(k + 1.0, uKareSay), uv);
  vRenk = vec4(aRenk, aDurum.w);
  #include <fog_vertex>
}`;

const FS = /* glsl */ `
uniform sampler2D uDoku;
uniform float uToplamali;
varying vec2 vUv0;
varying vec2 vUv1;
varying float vKaris;
varying vec4 vRenk;
#include <fog_pars_fragment>
void main() {
  vec4 t = mix(texture2D(uDoku, vUv0), texture2D(uDoku, vUv1), vKaris);
  float a = t.a * vRenk.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(t.rgb * vRenk.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Yumuşak yuvarlak nokta (kar, rüzgâr tozu, kıvılcım): kodla üretilir, açılışta bir kez. */
function yuvarlakDoku(boy: number, ic: number): THREE.CanvasTexture {
  const tv = document.createElement('canvas');
  tv.width = tv.height = boy;
  const c = tv.getContext('2d')!;
  const g = c.createRadialGradient(boy / 2, boy / 2, 0, boy / 2, boy / 2, boy / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(ic, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, boy, boy);
  const d = new THREE.CanvasTexture(tv);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

/** Bir atlas türünün havuzu: sabit kapasite, tek örnekli çizim. */
class Havuz {
  readonly mesh: THREE.Mesh;
  readonly kapasite: number;
  private geo: THREE.InstancedBufferGeometry;
  private aKonum: THREE.InstancedBufferAttribute;
  private aDurum: THREE.InstancedBufferAttribute;
  private aRenk: THREE.InstancedBufferAttribute;
  // Parçacık durumu
  readonly canli: Uint8Array;
  readonly kalici: Uint8Array; // ocak/kamp ateşi: süresiz döngü
  readonly kon: Float32Array;
  readonly hiz: Float32Array;
  readonly renk: Float32Array;
  readonly boy0: Float32Array;
  readonly boy1: Float32Array;
  readonly yas: Float32Array;
  readonly omur: Float32Array;
  readonly kare0: Float32Array;
  readonly fps: Float32Array;
  readonly donus: Float32Array;
  readonly donusHiz: Float32Array;
  readonly alfa: Float32Array;
  readonly en: Float32Array;
  readonly yercekimi: Float32Array;
  readonly surtunme: Float32Array;
  readonly dogumSira: Float32Array;
  readonly tabandan: Uint8Array; // sprite tabanı yerde sabit (sinematograf: düşmanın bacağını örtmesin)
  readonly kareSay: number;
  sayi = 0;
  private sira = 0;

  constructor(readonly ad: AtlasAdi, readonly t: AtlasTanim, doku: THREE.Texture, malzeme: THREE.ShaderMaterial) {
    const N = (this.kapasite = t.kapasite);
    this.kareSay = t.sutun * t.satir;
    const geo = (this.geo = new THREE.InstancedBufferGeometry());
    const taban = new THREE.PlaneGeometry(1, 1);
    geo.index = taban.index;
    geo.setAttribute('position', taban.getAttribute('position'));
    this.aKonum = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aDurum = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aRenk = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aKonum', this.aKonum);
    geo.setAttribute('aDurum', this.aDurum);
    geo.setAttribute('aRenk', this.aRenk);
    geo.instanceCount = 0;
    const m = malzeme.clone();
    m.uniforms.uDoku.value = doku;
    m.uniforms.uIzgara.value.set(t.sutun, t.satir);
    m.uniforms.uKareSay.value = this.kareSay;
    if (t.dosya) m.uniforms.uPay.value.set((0.5 * t.sutun) / 1024, (0.5 * t.satir) / (t.satir === 4 ? 512 : 1024)); // atlaslar 1024² ya da 1024×512
    if (t.toplamali) { m.blending = THREE.AdditiveBlending; m.fog = false; }
    if (ad === 'kivilcim') m.depthTest = false; // sinematograf: silahın içinde kaybolmasın
    this.mesh = new THREE.Mesh(geo, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = t.sira;
    this.mesh.name = `efekt:${ad}`;
    this.mesh.visible = false;
    const f = () => new Float32Array(N);
    this.canli = new Uint8Array(N); this.kalici = new Uint8Array(N); this.tabandan = new Uint8Array(N);
    this.kon = new Float32Array(N * 3); this.hiz = new Float32Array(N * 3); this.renk = new Float32Array(N * 3);
    this.boy0 = f(); this.boy1 = f(); this.yas = f(); this.omur = f(); this.kare0 = f(); this.fps = f();
    this.donus = f(); this.donusHiz = f(); this.alfa = f(); this.en = f(); this.yercekimi = f(); this.surtunme = f(); this.dogumSira = f();
  }

  /** Boş yuva; yoksa en eski (kalıcı olmayan) parçacığın yuvası. */
  yuva(etkinKapasite: number): number {
    let eski = -1, eskiSira = Infinity;
    for (let i = 0; i < etkinKapasite; i++) {
      if (!this.canli[i]) return i;
      if (!this.kalici[i] && this.dogumSira[i] < eskiSira) { eskiSira = this.dogumSira[i]; eski = i; }
    }
    return eski;
  }

  dogur(i: number): void {
    this.canli[i] = 1;
    this.kalici[i] = 0;
    this.tabandan[i] = 0;
    this.yas[i] = 0;
    this.dogumSira[i] = ++this.sira;
    this.hiz[i * 3] = this.hiz[i * 3 + 1] = this.hiz[i * 3 + 2] = 0;
    this.donusHiz[i] = this.yercekimi[i] = this.surtunme[i] = 0;
    this.en[i] = this.t.enBoy;
  }

  guncelle(dt: number, kamera: THREE.Camera, etkinKapasite: number, kivilcim: boolean): void {
    const kk = this.aKonum.array as Float32Array, kd = this.aDurum.array as Float32Array, kr = this.aRenk.array as Float32Array;
    let n = 0;
    const kp = kamera.position;
    for (let i = 0; i < this.kapasite; i++) {
      if (!this.canli[i]) continue;
      if (i >= etkinKapasite && !this.kalici[i]) { this.canli[i] = 0; continue; }
      this.yas[i] += dt;
      const o = this.yas[i] / this.omur[i];
      if (!this.kalici[i] && o >= 1) { this.canli[i] = 0; continue; }
      const j = i * 3;
      const s = Math.max(0, 1 - this.surtunme[i] * dt);
      this.hiz[j] *= s; this.hiz[j + 2] *= s;
      this.hiz[j + 1] = this.hiz[j + 1] * s - this.yercekimi[i] * dt;
      this.kon[j] += this.hiz[j] * dt; this.kon[j + 1] += this.hiz[j + 1] * dt; this.kon[j + 2] += this.hiz[j + 2] * dt;
      this.donus[i] += this.donusHiz[i] * dt;
      // Uzaktaki kalıcı ateşler çizilmez (sis zaten örter; boşuna doldurma maliyeti olmasın).
      if (this.kalici[i]) { const dx = this.kon[j] - kp.x, dz = this.kon[j + 2] - kp.z; if (dx * dx + dz * dz > 70 * 70) continue; }
      const oo = this.kalici[i] ? 0 : o;
      const boy = this.boy0[i] + (this.boy1[i] - this.boy0[i]) * Math.sqrt(oo);
      // Opaklık: kısa giriş, sonra sönüm (patlama ve dumanlar); kalıcılar sabit.
      const giris = this.kalici[i] ? 1 : Math.min(1, this.yas[i] / Math.min(0.08, this.omur[i] * 0.2));
      const alfa = this.alfa[i] * giris * (this.kalici[i] ? 1 : kivilcim ? 1 - oo * oo : 1 - oo);
      let kare = this.kare0[i] + this.yas[i] * this.fps[i];
      if (!this.kalici[i] && this.fps[i] === 0) kare = this.kare0[i] + oo * (this.kareSay - 1.001); // ömre yayılan tek geçiş
      kk[n * 4] = this.kon[j]; kk[n * 4 + 1] = this.kon[j + 1] + (this.tabandan[i] ? boy * 0.5 : 0); kk[n * 4 + 2] = this.kon[j + 2]; kk[n * 4 + 3] = boy;
      kd[n * 4] = kare; kd[n * 4 + 1] = this.donus[i]; kd[n * 4 + 2] = this.en[i]; kd[n * 4 + 3] = alfa;
      kr[n * 3] = this.renk[j]; kr[n * 3 + 1] = this.renk[j + 1]; kr[n * 3 + 2] = this.renk[j + 2];
      n++;
    }
    if (kivilcim) this.kivilcimYonu(kamera, n);
    this.sayi = n;
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n > 0) { this.aKonum.needsUpdate = true; this.aDurum.needsUpdate = true; this.aRenk.needsUpdate = true; }
  }

  // Kıvılcım: hız yönünde uzamış dörtgen; ekrandaki dönüşü hızın ekran izdüşümünden hesaplanır.
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private kivilcimYonu(kamera: THREE.Camera, n: number): void {
    const kk = this.aKonum.array as Float32Array, kd = this.aDurum.array as Float32Array;
    let m = 0;
    for (let i = 0; i < this.kapasite && m < n; i++) {
      if (!this.canli[i]) continue;
      const j = i * 3;
      this.a.set(kk[m * 4], kk[m * 4 + 1], kk[m * 4 + 2]).applyMatrix4(kamera.matrixWorldInverse);
      this.b.set(kk[m * 4] + this.hiz[j] * 0.02, kk[m * 4 + 1] + this.hiz[j + 1] * 0.02, kk[m * 4 + 2] + this.hiz[j + 2] * 0.02).applyMatrix4(kamera.matrixWorldInverse);
      // Görüş uzayında yön (z bölümüyle kabaca ekran yönü).
      const ax = this.a.x / -this.a.z, ay = this.a.y / -this.a.z, bx = this.b.x / -this.b.z, by = this.b.y / -this.b.z;
      kd[m * 4 + 1] = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
      m++;
    }
  }
}

class Efektler {
  private havuzlar = new Map<AtlasAdi, Havuz>();
  private sahne: THREE.Scene | null = null;
  private dokular: THREE.Texture[] = [];
  private gpuyaGitti = false;
  private rs: () => number;
  // Kar (Albarstı geçidi)
  private kar: THREE.Points | null = null;
  private karHiz = new Float32Array(BUTCE.kar);
  private karAlani: { x: number; z: number; r: number } | null = null;
  private karAcik = false;
  // Rüzgâr tozu (Kart 14)
  private ruzgarTozu: { guncelle: (dt: number) => void; noktalar: THREE.Points } | null = null;
  // Kurt koşu tozu zamanlayıcıları (kurt başına; nesne yaratmaz, ilk görüşte bir kez anahtar eklenir).
  private kosuSaat = new WeakMap<object, number>();
  private zaman = 0;
  /** Deneme: en kalabalık anda canlı parçacık. */
  enCok = 0;
  /** Deneme: tür başına çıkarma sayısı. */
  readonly cikan: Record<EfektTuru, number> = { agirToz: 0, kacinmaToz: 0, yereVurmaToz: 0, kosuToz: 0, namluDuman: 0, kivilcim: 0 };

  constructor() {
    let tohum = 0x15efe;
    this.rs = () => { tohum = (tohum + 0x6d2b79f5) >>> 0; let t = tohum; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /**
   * three.js her nesne/malzeme/doku için uuid'i Math.random ile üretir. Efekt nesneleri açılışta kendi rastgeleliğimizle
   * yaratılır: oyunun tohumlu Math.random dizisi (düşman kişilikleri, Kart 08 deneme tekrarlanabilirliği) kaymasın.
   */
  kendiRastgele<T>(f: () => T): T {
    const eski = Math.random;
    Math.random = this.rs;
    try { return f(); } finally { Math.random = eski; }
  }

  /** Sahne kurulurken bir kez: bütün havuzlar ve dokular ayrılır. */
  kur(sahne: THREE.Scene): void {
    if (this.sahne) return;
    this.kendiRastgele(() => this.kurIc(sahne));
  }

  private kurIc(sahne: THREE.Scene): void {
    this.sahne = sahne;
    const taban = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        uDoku: { value: null }, uIzgara: { value: new THREE.Vector2(1, 1) }, uKareSay: { value: 1 }, uPay: { value: new THREE.Vector2() }, uToplamali: { value: 0 },
      }]),
    });
    const yukleyici = new THREE.TextureLoader();
    const taban2 = import.meta.env.BASE_URL;
    for (const ad of Object.keys(ATLASLAR) as AtlasAdi[]) {
      const t = ATLASLAR[ad];
      let doku: THREE.Texture;
      if (t.dosya) {
        doku = yukleyici.load(taban2 + t.dosya);
        doku.generateMipmaps = false;
        doku.minFilter = THREE.LinearFilter;
        doku.magFilter = THREE.LinearFilter;
      } else doku = yuvarlakDoku(32, 0.35);
      doku.colorSpace = THREE.SRGBColorSpace;
      this.dokular.push(doku);
      const h = new Havuz(ad, t, doku, taban);
      this.havuzlar.set(ad, h);
      sahne.add(h.mesh);
    }
  }

  private havuz(ad: AtlasAdi): Havuz { return this.havuzlar.get(ad)!; }
  private get yogunluk(): number { return Math.max(0, Math.min(1, ayar.efektYogunluk ?? 1)); }
  private etkin(h: Havuz): number { return Math.max(1, Math.round(h.kapasite * this.yogunluk)); }

  /** Kar zemini olan yer (Albarstı geçidi): burada kuru toz kalkmaz. */
  kuruZemin(x: number, z: number): boolean {
    const k = this.karAlani;
    return !k || Math.hypot(x - k.x, z - k.z) > k.r;
  }

  /** Tek giriş: bir anlık efekt çıkar. yon: radyan (oyundaki bakış açısı, atan2(x, z)). */
  cikar(tur: EfektTuru, konum: THREE.Vector3 | { x: number; y: number; z: number }, yon = 0): void {
    if (!this.sahne || this.yogunluk <= 0) return;
    this.cikan[tur]++;
    const rs = this.rs;
    const kuru = this.kuruZemin(konum.x, konum.z);
    switch (tur) {
      // Sinematograf: her ağır vuruşta (isabete bakmaz); karda soğuk kar tozu #B9C6D3.
      case 'agirToz': this.patlama(konum.x, konum.z, 1.3, 0.7, 0.7, kuru); break; // son denetim: 0,6 → 0,7
      case 'kacinmaToz': this.patlama(konum.x, konum.z, 0.9, 0.5, 0.5, kuru); break;
      case 'yereVurmaToz': {
        // 3 adet, 2,2 m, 1,2 m yarıçaplı halka (uyarı halkasını örtmesin).
        for (let i = 0; i < 3; i++) {
          const a = yon + (i / 3) * Math.PI * 2;
          this.patlama(konum.x + Math.sin(a) * 1.2, konum.z + Math.cos(a) * 1.2, 2.2, 0.9, 0.55, kuru);
        }
        break;
      }
      case 'kosuToz': {
        if (!kuru) break;
        const h = this.havuz('tozBulut');
        const i = h.yuva(this.etkin(h));
        if (i < 0) break;
        h.dogur(i);
        this.yerKoy(h, i, konum.x + (rs() - 0.5) * 0.3, zeminY(konum.x, konum.z) + 0.3, konum.z + (rs() - 0.5) * 0.3); // Kart 17: yerden
        h.boy0[i] = 0.5; h.boy1[i] = 0.8; h.omur[i] = 1.0; h.alfa[i] = 0.35;
        h.kare0[i] = Math.floor(rs() * h.kareSay); h.fps[i] = 30; h.donus[i] = rs() * 6.28; h.donusHiz[i] = (rs() - 0.5) * 0.6;
        h.hiz[i * 3] = ruzgar.x * 0.4; h.hiz[i * 3 + 1] = 0.25; h.hiz[i * 3 + 2] = ruzgar.z * 0.4;
        this.tozRengi(h, i, true);
        break;
      }
      case 'namluDuman': {
        const h = this.havuz('inceDuman');
        // Sinematograf: 2 parçacık, 0,4→1,0 m, 1,2 sn, opaklık 0,45 (tüfekçiyi ve uyarıyı örtmesin); karda #A9ABAD.
        for (let k = 0; k < Math.max(1, Math.round(2 * this.yogunluk)); k++) {
          const i = h.yuva(this.etkin(h));
          if (i < 0) break;
          h.dogur(i);
          const ileri = 0.15 + k * 0.3;
          this.yerKoy(h, i, konum.x + Math.sin(yon) * ileri, konum.y + k * 0.05, konum.z + Math.cos(yon) * ileri);
          h.boy0[i] = 0.4; h.boy1[i] = 1.0; h.omur[i] = 1.2; h.alfa[i] = 0.45;
          h.kare0[i] = Math.floor(rs() * h.kareSay); h.fps[i] = 24; h.donus[i] = rs() * 6.28; h.donusHiz[i] = (rs() - 0.5) * 0.5;
          h.hiz[i * 3] = Math.sin(yon) * (1.2 - k * 0.4) + ruzgar.x * 0.4; h.hiz[i * 3 + 1] = 0.4; h.hiz[i * 3 + 2] = Math.cos(yon) * (1.2 - k * 0.4) + ruzgar.z * 0.4;
          h.surtunme[i] = 1.5;
          carpan(h, i, kuru ? 0xd8d0c0 : 0xa9abad, 3);
        }
        break;
      }
      case 'kivilcim': {
        const h = this.havuz('kivilcim');
        // Karlı zeminde toplamalı karışım görünmez: orada normal karışım (sinematograf).
        (h.mesh.material as THREE.ShaderMaterial).blending = kuru ? THREE.AdditiveBlending : THREE.NormalBlending;
        const adet = Math.max(4, Math.round(18 * this.yogunluk));
        for (let k = 0; k < adet; k++) {
          const i = h.yuva(this.etkin(h));
          if (i < 0) break;
          h.dogur(i);
          this.yerKoy(h, i, konum.x, konum.y, konum.z);
          // Saçılma: çarpışma noktasından yarım küre (yukarı ağırlıklı), saldırgana doğru değil yanlara.
          const a = rs() * Math.PI * 2, e = 0.15 + rs() * 1.1, v = 3 + rs() * 2; // 3–5 m/sn: düşmanı örtmesin
          h.hiz[i * 3] = Math.cos(a) * Math.cos(e) * v; h.hiz[i * 3 + 1] = Math.sin(e) * v; h.hiz[i * 3 + 2] = Math.sin(a) * Math.cos(e) * v;
          h.yercekimi[i] = 9; h.surtunme[i] = 2;
          h.boy0[i] = h.boy1[i] = 0.25; h.en[i] = 0.24; // 0,06 × 0,25 m
          h.omur[i] = 0.12 + rs() * 0.12; // ≤0,25 sn (kart)
          h.alfa[i] = 1; h.fps[i] = 0; h.kare0[i] = 0;
          // #FFB938 → #FF6A12, beyaz çekirdek yok (beyaz uyarıyla karışmasın, E.2); çayırda toplamalı ×1,3.
          rc.setHex(0xffb938).lerp(rc2.setHex(0xff6a12), rs());
          const g = kuru ? 1.3 : 1;
          h.renk[i * 3] = rc.r * g; h.renk[i * 3 + 1] = rc.g * g; h.renk[i * 3 + 2] = rc.b * g;
        }
        break;
      }
    }
  }

  private yerKoy(h: Havuz, i: number, x: number, y: number, z: number): void { h.kon[i * 3] = x; h.kon[i * 3 + 1] = y; h.kon[i * 3 + 2] = z; }
  private tozRengi(h: Havuz, i: number, kuru: boolean): void {
    // Çayır #C9A56E, kar #B9C6D3; atlas dokusu orta gri olduğu için ×1,7 ile çarpan tonuna çıkar.
    carpan(h, i, kuru ? 0xc9a56e : 0xb9c6d3, 3.5);
  }

  private patlama(x: number, z: number, boy: number, sure: number, alfa: number, kuru: boolean): void {
    const h = this.havuz('tozPatlama');
    const i = h.yuva(this.etkin(h));
    if (i < 0) return;
    h.dogur(i);
    h.tabandan[i] = 1;
    this.yerKoy(h, i, x, zeminY(x, z) - boy * 0.08, z); // Kart 17: yerden
    h.boy0[i] = boy * 0.55; h.boy1[i] = boy; h.omur[i] = sure; h.alfa[i] = alfa;
    h.kare0[i] = 0; h.fps[i] = 0; h.donus[i] = (this.rs() - 0.5) * 0.4; h.donusHiz[i] = 0;
    this.tozRengi(h, i, kuru);
  }

  /** Kalıcı ateş (ocak közü ya da kamp ateşi): alev dilleri + duman sütunu; süresiz döngü. */
  atesEkle(x: number, y: number, z: number, tur: 'ocak' | 'kamp'): void {
    if (!this.sahne) return;
    const alev = this.havuz('kucukAlev'), duman = this.havuz('dumanSutun');
    const dil = tur === 'kamp' ? 3 : 2;
    const ah = tur === 'kamp' ? 1.1 : 0.85; // 0,6×1,1 ve 0,45×0,85 m (atlas oranı 0,53)
    for (let k = 0; k < dil; k++) {
      const i = alev.yuva(alev.kapasite);
      if (i < 0) break;
      alev.dogur(i);
      alev.kalici[i] = 1;
      const a = (k / dil) * Math.PI * 2;
      const r = dil > 1 ? 0.12 : 0;
      this.yerKoy(alev, i, x + Math.sin(a) * r, y + ah * 0.45, z + Math.cos(a) * r);
      alev.boy0[i] = alev.boy1[i] = ah * (k === 0 ? 1 : 0.8);
      alev.omur[i] = 1; alev.alfa[i] = 1; alev.fps[i] = 30; alev.kare0[i] = Math.floor(this.rs() * alev.kareSay);
      alev.donus[i] = 0; alev.renk[i * 3] = alev.renk[i * 3 + 1] = alev.renk[i * 3 + 2] = 1.3; // toplamalı ×1,3
    }
    const i = duman.yuva(duman.kapasite);
    if (i < 0) return;
    duman.dogur(i);
    duman.kalici[i] = 1;
    // Sinematograf: atlas oranı 0,4 korunur (0,88×2,2 ve 1,2×3 m); taban 0,9 m'den başlar.
    const dh = tur === 'kamp' ? 3 : 2.2;
    this.yerKoy(duman, i, x, y + 0.9 + dh * 0.5, z);
    duman.boy0[i] = duman.boy1[i] = dh;
    duman.omur[i] = 1; duman.alfa[i] = 0.35; duman.fps[i] = 24; duman.kare0[i] = Math.floor(this.rs() * duman.kareSay);
    carpan(duman, i, 0x9a948c, 2.5);
  }

  /**
   * Kurt koşu tozu: hız > 4 m/sn iken kurt başına 0,4 sn'de bir toz bulutu; yalnız kuru zeminde.
   * sahip: kurt nesnesi (zamanlayıcı anahtarı).
   */
  kosuTozu(sahip: object, konum: THREE.Vector3, hiz: number, dt: number): void {
    if (hiz <= 4 || !this.kuruZemin(konum.x, konum.z) || this.yogunluk <= 0) return;
    const t = (this.kosuSaat.get(sahip) ?? this.rs() * 0.4) - dt;
    if (t > 0) { this.kosuSaat.set(sahip, t); return; }
    this.kosuSaat.set(sahip, 0.4 / this.yogunluk);
    this.cikar('kosuToz', konum);
  }

  /** Kart 14 rüzgâr tozu (sahne.ts'ten taşındı): görünüş aynı. */
  ruzgarTozuKur(sahne: THREE.Scene, oyuncu: THREE.Object3D): void {
    const N = BUTCE.ruzgar;
    // Kendi rastgeleliği: oyunun (ve denemenin) tohumlu Math.random dizisini kaydırmasın.
    let tohum = 0x5eed;
    const rs = () => { tohum = (tohum + 0x6d2b79f5) >>> 0; let t = tohum; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const kon = new Float32Array(N * 3);
    const renk = new Float32Array(N * 4);
    const omur = new Float32Array(N);
    const yas = new Float32Array(N);
    const hiz = new Float32Array(N);
    const taban = new Float32Array(N * 3);
    const toz = new THREE.Color(0xd8c9a0), yaprak = new THREE.Color(0x9aa052);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(kon, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(renk, 4));
    const doku = yuvarlakDoku(32, 0.6);
    doku.colorSpace = THREE.NoColorSpace; // Kart 14'teki gibi
    const mat = new THREE.PointsMaterial({ size: 0.25, map: doku, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
    const noktalar = new THREE.Points(geo, mat);
    noktalar.frustumCulled = false;
    noktalar.name = 'ruzgar';
    noktalar.renderOrder = 5;
    const dogur = (i: number, ilk: boolean) => {
      const p = oyuncu.position;
      let ox = 0, oz = 0;
      for (let d = 0; d < 8; d++) {
        const a = rs() * Math.PI * 2, r = 3 + rs() * 6;
        ox = Math.sin(a) * r; oz = Math.cos(a) * r;
        if (ilk || ox * ruzgar.x + oz * ruzgar.z < 0) break;
      }
      kon[i * 3] = p.x + ox;
      kon[i * 3 + 1] = p.y + 0.3 + rs() * 1.5; // Kart 17: oyuncunun yerinden
      kon[i * 3 + 2] = p.z + oz;
      omur[i] = 3 + rs();
      yas[i] = ilk ? rs() * omur[i] : 0;
      hiz[i] = 2.2 + (rs() - 0.5);
      const r = rs() < 0.25 ? yaprak : toz;
      taban[i * 3] = r.r; taban[i * 3 + 1] = r.g; taban[i * 3 + 2] = r.b;
    };
    for (let i = 0; i < N; i++) dogur(i, true);
    let simdi = 0;
    const guncelle = (dt: number) => {
      simdi += dt;
      const p = oyuncu.position;
      // Kar geçidinde rüzgâr tozu yok (teknik sanatçı: kar ile birlikte bütçeyi aşmasın).
      noktalar.visible = this.kuruZemin(p.x, p.z) && !this.karAcik; // kar açıkken yok: tavan 300 koda bağlı
      if (!noktalar.visible) return;
      const etkin = Math.round(N * this.yogunluk);
      geo.setDrawRange(0, etkin);
      for (let i = 0; i < etkin; i++) {
        yas[i] += dt;
        kon[i * 3] += ruzgar.x * hiz[i] * dt;
        kon[i * 3 + 2] += ruzgar.z * hiz[i] * dt;
        kon[i * 3 + 1] += Math.sin(simdi * 2 + i) * 0.1 * dt;
        const ox = kon[i * 3] - p.x, oz = kon[i * 3 + 2] - p.z;
        if (yas[i] >= omur[i] || ox * ox + oz * oz > 81) dogur(i, false);
        // İlk ve son 0,5 sn solar; saydamlık 0,6–0,8, 0,25 m (Kart 14 sinematograf denetimi).
        const s = Math.min(1, yas[i] / 0.5, (omur[i] - yas[i]) / 0.5);
        renk[i * 4] = taban[i * 3]; renk[i * 4 + 1] = taban[i * 3 + 1]; renk[i * 4 + 2] = taban[i * 3 + 2];
        renk[i * 4 + 3] = Math.max(0, s) * (0.6 + 0.2 * ((i * 7) % 3) / 2);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    };
    sahne.add(noktalar);
    this.ruzgarTozu = { guncelle, noktalar };
  }

  /** Albarstı geçidi karı: kamera çevresinde yumuşak taneler; rüzgâr yönünde sürüklenir, salınır. */
  karKur(sahne: THREE.Scene, merkezX: number, merkezZ: number, yaricap: number): void {
    this.kendiRastgele(() => this.karKurIc(sahne, merkezX, merkezZ, yaricap));
  }

  private karKurIc(sahne: THREE.Scene, merkezX: number, merkezZ: number, yaricap: number): void {
    this.karAlani = { x: merkezX, z: merkezZ, r: yaricap };
    const N = BUTCE.kar;
    const kp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      kp[i * 3] = (this.rs() - 0.5) * 2; kp[i * 3 + 1] = this.rs(); kp[i * 3 + 2] = (this.rs() - 0.5) * 2; // birim kutuda, ilk karede kameraya taşınır
      this.karHiz[i] = 0.9 + this.rs() * 0.6;
    }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.BufferAttribute(kp, 3));
    kg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4));
    const doku = yuvarlakDoku(32, 0.45);
    // Sinematograf: beyaz zeminde okunsun diye #D4E0EC, opaklık 0,85; kameraya 1,5 m'den yakın tane söner.
    this.kar = new THREE.Points(kg, new THREE.PointsMaterial({ color: 0xd4e0ec, size: 0.1, map: doku, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
    this.kar.frustumCulled = false;
    this.kar.name = 'kar';
    this.kar.visible = false;
    this.kar.userData.ilk = true;
    sahne.add(this.kar);
  }

  /** Albarstı karı görünsün mü (oyuncu geçide yakınken). */
  karGoster(acik: boolean): void { this.karAcik = acik; }

  private karGuncelle(dt: number, kamera: THREE.Camera): void {
    const kar = this.kar;
    if (!kar) return;
    kar.visible = this.karAcik && this.yogunluk > 0;
    if (!kar.visible) return;
    const p = kar.geometry.getAttribute('position') as THREE.BufferAttribute;
    const a = p.array as Float32Array;
    const etkin = Math.round(BUTCE.kar * this.yogunluk);
    kar.geometry.setDrawRange(0, etkin);
    const renk = (kar.geometry.getAttribute('color') as THREE.BufferAttribute).array as Float32Array;
    // Kamera çevresinde 16 m kutu (±8 m), 0–7 m yükseklik; yarısı ±4 m içinde (kameraya yakın yoğun).
    const c = kamera.position;
    const ilk = kar.userData.ilk === true;
    kar.userData.ilk = false;
    const t = this.zaman;
    if (ilk) for (let i = 0; i < BUTCE.kar; i++) { const R = i % 2 === 0 ? 4 : 8; a[i * 3] = c.x + a[i * 3] * R; a[i * 3 + 1] = a[i * 3 + 1] * 7; a[i * 3 + 2] = c.z + a[i * 3 + 2] * R; }
    for (let i = 0; i < etkin; i++) {
      const R = i % 2 === 0 ? 4 : 8;
      a[i * 3 + 1] -= 1.2 * this.karHiz[i] * dt;
      const sal = Math.sin(t * 1.3 + i * 1.7) * 0.35;
      a[i * 3] += (ruzgar.x * 0.6 + sal * ruzgar.z) * dt;
      a[i * 3 + 2] += (ruzgar.z * 0.6 - sal * ruzgar.x) * dt;
      if (a[i * 3 + 1] < 0) a[i * 3 + 1] += 7;
      // Kamera kutusundan çıkanı karşı yüze sar (yeni nesne yok, sürekli akış).
      let dx = a[i * 3] - c.x, dz = a[i * 3 + 2] - c.z;
      if (dx > R) dx -= 2 * R; else if (dx < -R) dx += 2 * R;
      if (dz > R) dz -= 2 * R; else if (dz < -R) dz += 2 * R;
      a[i * 3] = c.x + dx; a[i * 3 + 2] = c.z + dz;
      const dy = a[i * 3 + 1] - c.y;
      const u = Math.sqrt(dx * dx + dy * dy + dz * dz);
      renk[i * 4] = renk[i * 4 + 1] = renk[i * 4 + 2] = 1;
      renk[i * 4 + 3] = 0.85 * Math.min(1, Math.max(0, (u - 1) / 0.5));
    }
    p.needsUpdate = true;
    (kar.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  }

  /** Her kare bir kez (main.ts). */
  guncelle(dt: number, kamera: THREE.Camera, cizer?: THREE.WebGLRenderer): void {
    if (!this.sahne) return;
    this.zaman += dt;
    // Teknik sanatçı: dokular yüklenince hemen GPU'ya gönderilir (ilk efektte takılma olmasın).
    if (!this.gpuyaGitti && cizer && this.dokular.every((d) => d.image)) {
      for (const d of this.dokular) cizer.initTexture(d);
      this.gpuyaGitti = true;
    }
    kamera.updateMatrixWorld();
    for (const [ad, h] of this.havuzlar) h.guncelle(dt, kamera, this.etkin(h), ad === 'kivilcim');
    this.ruzgarTozu?.guncelle(dt);
    this.karGuncelle(dt, kamera);
    const s = this.sayi();
    if (s > this.enCok) this.enCok = s;
  }

  /** Ekranda (çizilen) canlı parçacık sayısı: atlas + kıvılcım + kar + rüzgâr tozu. */
  sayi(): number {
    let n = 0;
    for (const h of this.havuzlar.values()) n += h.sayi;
    if (this.kar?.visible) n += this.kar.geometry.drawRange.count === Infinity ? BUTCE.kar : this.kar.geometry.drawRange.count;
    const r = this.ruzgarTozu?.noktalar;
    if (r?.visible) n += r.geometry.drawRange.count === Infinity ? BUTCE.ruzgar : r.geometry.drawRange.count;
    return n;
  }

  /** Deneme ve gösterge için: tür başına canlı sayı. */
  turSayilari(): Record<string, number> {
    const o: Record<string, number> = {};
    for (const [ad, h] of this.havuzlar) o[ad] = h.sayi;
    return o;
  }

  /** Tüm anlık parçacıkları söndür (yeniden başlarken); kalıcı ateşler kalır. */
  temizle(): void {
    for (const h of this.havuzlar.values()) for (let i = 0; i < h.kapasite; i++) if (!h.kalici[i]) h.canli[i] = 0;
    this.enCok = 0;
  }
}

export const efekt = new Efektler();
