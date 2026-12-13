// 8.4: Almambet'in Meshy modeli, hareketleri ve kodla yapılan kılıç, kalkan, altın halka
// (docs/teknik/8.4-almambet-plani.md). Hareketler Manas'ınkilerden ayrı (Kural E.6).
// Silah biçimi kültür görüşüyle: tek ağızlı, hafif eğri bozkır kılıcı; küçük yuvarlak ahşap-deri kalkan, altın kenar.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { yumrukYap } from './manasModel';

const BOY = 1.82; // m: Manas'tan biraz kısa ve ince (silüet farkı, 8.4)
/** Almambet'in eli (RightHand kemik uzayı, ~1 cm birim): başparmak Manas'ınkinden 2 birim uzun. */
const EL = { eklem: 12.5, basUst: 15.2, basY: 7 };
const YUMRUK_R = 2.6, PARMAK_X = 1.4, SAP_Z = -2.5;

const KLIP = {
  bekle: 'Idle_3', savas: 'Combat_Stance', yuru: 'Walk_Fight_Forward', kos: 'run_fast_2',
  kesme: 'Attack', savurma: 'Reaping_Swing', kalkan: 'Shield_Push_Left',
  tas: 'Charged_Spell_Cast', seslen: 'Sword_Shout', comel: 'Kneel_on_One_Knee_and_Stand',
} as const;
type Ad = keyof typeof KLIP;
const DONGU: Ad[] = ['bekle', 'savas', 'yuru', 'kos'];
/** Zincir (E.6): tepeden kesme → yatay savurma → kalkanla itiş. Thrust_Slash silahsız sol kol hareketi çıktı (kalkan yüzü kapatıyordu), reddedildi. */
const ZINCIR: Ad[] = ['kesme', 'savurma', 'kalkan'];
/** Denetimle sabitlenen darbe anı (klip oranı): savurmanın en hızlı anı takip bölümünde, kalkan yüzün önüne geliyor. */
const DARBE_ORAN: Partial<Record<Ad, number>> = { savurma: 0.45 };
const SONRA: Partial<Record<Ad, number>> = { savurma: 0.3 };

interface Tek { ad: Ad; bas: number; son: number; vurus: number; hiz: number; cb: (() => void) | null; }

export class AlmambetModel {
  hazir = false;
  private mixer: THREE.AnimationMixer | null = null;
  private eylem = new Map<Ad, THREE.AnimationAction>();
  private vurusAn = new Map<Ad, number>();
  private comelAn = 1;
  private dogalHiz = { yuru: 1.3, kos: 5.5 }; // m/sn: klip kökü güvenilmez ölçüldü (yerinde yürüme / aşırı koşu), göz kararı değil denetimle ayarlanır
  private tek: Tek | null = null;
  private tekAgirlik = 0;
  private zincir = 0;
  private onceki = new THREE.Vector3();
  private hiz = 0;
  private dongW = new Map<Ad, number>();

  constructor(private grup: THREE.Group) {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/almambet.glb`, (g) => this.kur(g), undefined, () => { /* yer tutucu kalır */ });
  }

  private kur(g: { scene: THREE.Group; animations: THREE.AnimationClip[] }): void {
    const m = g.scene;
    const kutu = new THREE.Box3().setFromObject(m);
    const olcek = BOY / Math.max(0.01, kutu.max.y - kutu.min.y);
    m.scale.setScalar(olcek);
    m.position.y = -kutu.min.y * olcek;
    m.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    for (const c of this.grup.children) c.visible = false;
    this.grup.add(m);
    m.updateMatrixWorld(true);
    // Parçalar dinlenme duruşunda (bağlama pozu) yerleştirilir.
    // Perçemdeki halka: dokuda kremden altına boyandı (model hattı, 8.4).
    this.kilicTak(m);
    this.kalkanTak(m);

    this.mixer = new THREE.AnimationMixer(m);
    for (const [ad, adi] of Object.entries(KLIP) as [Ad, string][]) {
      const k = g.animations.find((a) => a.name === adi);
      if (!k) continue;
      kokSabitle(k);
      const e = this.mixer.clipAction(k);
      e.play();
      e.weight = 0;
      if (!DONGU.includes(ad)) e.timeScale = 0;
      this.eylem.set(ad, e);
    }
    for (const ad of ZINCIR) { const o = DARBE_ORAN[ad], e = this.eylem.get(ad); if (e) this.vurusAn.set(ad, o !== undefined ? o * e.getClip().duration : this.enHizliAn(m, ad)); }
    this.comelAn = this.enAlcakAn(m);
    for (const e of this.eylem.values()) e.weight = 0;
    this.onceki.copy(this.grup.position);
    this.hazir = this.eylem.has('bekle');
  }

  /** Saldırı: zincirin sıradaki hareketi; darbe anında cb çağrılır. */
  saldir(cb: () => void): void {
    const ad = ZINCIR[this.zincir++ % ZINCIR.length];
    const v = this.vurusAn.get(ad) ?? 0.5;
    const e = this.eylem.get(ad);
    if (!e) { cb(); return; }
    this.basla({ ad, bas: Math.max(0, v - 0.5), son: Math.min(e.getClip().duration, v + (SONRA[ad] ?? 0.45)), vurus: v, hiz: 1.15, cb });
  }

  /** Yada taşı: büyü hareketi baştan sona. */
  tas(): void {
    const e = this.eylem.get('tas');
    if (e) this.basla({ ad: 'tas', bas: 0, son: e.getClip().duration, vurus: -1, hiz: 1.3, cb: null });
  }

  /** "Arkanda!": kılıcı havaya kaldırıp bağırır (klibin kalkış bölümü). */
  seslen(): void {
    if (this.tek && this.tek.cb) return; // saldırıyı kesmez
    const e = this.eylem.get('seslen');
    if (e) { const d = e.getClip().duration; this.basla({ ad: 'seslen', bas: d * 0.05, son: d * 0.45, vurus: -1, hiz: 1.4, cb: null }); }
  }

  private basla(t: Tek): void {
    if (this.tek?.cb) this.tek.cb(); // yarıda kalan darbe kaybolmasın
    const e = this.eylem.get(t.ad);
    if (!e) return;
    if (this.tek && this.tek.ad !== t.ad) { const o = this.eylem.get(this.tek.ad); if (o) o.weight = 0; }
    e.time = t.bas;
    this.tek = t;
  }

  guncelle(dt: number, savasta: boolean, gizli: boolean): void {
    if (!this.mixer) return;
    const p = this.grup.position;
    const anlik = Math.hypot(p.x - this.onceki.x, p.z - this.onceki.z) / Math.max(dt, 1e-3);
    this.onceki.copy(p);
    this.hiz += (Math.min(anlik, 12) - this.hiz) * Math.min(1, dt * 10);

    let dongu: Ad = savasta ? 'savas' : 'bekle';
    if (this.hiz > 3.4) dongu = 'kos';
    else if (this.hiz > 0.25) dongu = 'yuru';
    const comel = gizli && dongu !== 'yuru' && dongu !== 'kos';

    // Tek seferlik hareket
    const t = this.tek;
    if (t) {
      const e = this.eylem.get(t.ad)!;
      const once = e.time;
      e.time = Math.min(t.son, e.time + dt * t.hiz);
      if (t.cb && once < t.vurus && e.time >= t.vurus) { const cb = t.cb; t.cb = null; cb(); }
      if (e.time >= t.son) { if (t.cb) t.cb(); this.tek = null; }
    }
    const hedefTek = this.tek ? 1 : 0;
    this.tekAgirlik += (hedefTek - this.tekAgirlik) * Math.min(1, dt * 12);
    if (this.tek) this.eylem.get(this.tek.ad)!.weight = this.tekAgirlik;

    const kalan = 1 - this.tekAgirlik;
    const hiz = Math.min(1, dt * 8);
    for (const ad of [...DONGU, 'comel'] as Ad[]) {
      const e = this.eylem.get(ad);
      if (!e) continue;
      const hedef = (comel ? ad === 'comel' : ad === dongu) ? 1 : 0;
      const w = (this.dongW.get(ad) ?? 0) + (hedef - (this.dongW.get(ad) ?? 0)) * hiz;
      this.dongW.set(ad, w);
      e.weight = w * kalan;
    }
    const c = this.eylem.get('comel');
    if (c) c.time = this.comelAn; // gizlenirken diz çöküp bekler
    const yu = this.eylem.get('yuru'), ko = this.eylem.get('kos');
    if (yu) yu.timeScale = THREE.MathUtils.clamp(this.hiz / this.dogalHiz.yuru, 0.6, 2.2);
    if (ko) ko.timeScale = THREE.MathUtils.clamp(this.hiz / this.dogalHiz.kos, 0.7, 1.6);
    // Bitmiş tek hareketin ağırlığı sönerken son karede durur.
    for (const ad of ZINCIR.concat(['tas', 'seslen'])) if (!this.tek || this.tek.ad !== ad) { const e = this.eylem.get(ad); if (e) e.weight *= 1 - Math.min(1, dt * 12); }
    this.mixer.update(dt);
  }

  /** Sağ elin en hızlı anı = darbe anı. */
  private enHizliAn(m: THREE.Object3D, ad: Ad): number {
    const e = this.eylem.get(ad)!, el = m.getObjectByName('RightHand')!;
    const k = e.getClip(), N = 60;
    for (const x of this.eylem.values()) x.weight = 0;
    e.weight = 1;
    let enT = k.duration * 0.4, enV = -1;
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      e.time = (k.duration * i) / N;
      this.mixer!.update(0);
      m.updateMatrixWorld(true);
      el.getWorldPosition(b);
      if (i > 0 && a.distanceTo(b) > enV) { enV = a.distanceTo(b); enT = e.time; }
      a.copy(b);
    }
    e.weight = 0;
    return enT;
  }

  /** Diz çökmenin en alçak anı (kalça en aşağıda). */
  private enAlcakAn(m: THREE.Object3D): number {
    const e = this.eylem.get('comel'), h = m.getObjectByName('Hips');
    if (!e || !h) return 1;
    for (const x of this.eylem.values()) x.weight = 0;
    e.weight = 1;
    const k = e.getClip(), v = new THREE.Vector3();
    let enT = k.duration * 0.4, enY = Infinity;
    for (let i = 0; i <= 40; i++) {
      e.time = (k.duration * i) / 40;
      this.mixer!.update(0);
      m.updateMatrixWorld(true);
      h.getWorldPosition(v);
      if (v.y < enY) { enY = v.y; enT = e.time; }
    }
    e.weight = 0;
    return enT;
  }

  /** Kılıç sağ yumruğa: kabza kemiğin Z ekseninde, ağız başparmak yanında, keskin kenar parmak yönünde. */
  private kilicTak(m: THREE.Object3D): void {
    const el = m.getObjectByName('RightHand');
    if (!el) return;
    yumrukYap(m, el, EL);
    const kap = new THREE.Group();
    kap.add(kilicYap());
    kap.position.set(PARMAK_X - YUMRUK_R, EL.eklem, SAP_Z);
    kap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
    kap.scale.setScalar(1 / el.getWorldScale(new THREE.Vector3()).x);
    el.add(kap);
  }

  /** Kalkan sol önkolun dış yüzüne (dinlenme duruşunda dışa bakan yön). */
  private kalkanTak(m: THREE.Object3D): void {
    const kol = m.getObjectByName('LeftForeArm'), el = m.getObjectByName('LeftHand');
    if (!kol || !el) return;
    const ters = kol.getWorldQuaternion(new THREE.Quaternion()).invert();
    const yan = new THREE.Vector3(1, 0, 0).applyQuaternion(ters); // karakterin solu (+X) kemik uzayında
    yan.y = 0;
    yan.normalize();
    const sw = kol.getWorldScale(new THREE.Vector3()).x;
    const boy = el.position.length();
    const kap = new THREE.Group();
    kap.add(kalkanYap());
    kap.position.set(0, boy * 0.55, 0).addScaledVector(yan, KALKAN_ARA / sw);
    kap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), yan);
    kap.scale.setScalar(1 / sw);
    kol.add(kap);
  }
}

const KALKAN_ARA = 0.075; // m: önkol ekseninden kalkanın iç yüzüne

const ALTIN = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.85, roughness: 0.35});
const KARA_CELIK = new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.85, roughness: 0.32 });
const DEMIR = new THREE.MeshStandardMaterial({ color: 0x2b2b2e, metalness: 0.7, roughness: 0.5 });
const DERI = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 });
const KALKAN_DERI = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 });

/** Tek ağızlı, hafif eğri kılıç (m). Yerel: +Y ağız yönü, +X keskin kenar, köken siperde. */
export function kilicYap(agizMat: THREE.Material = KARA_CELIK): THREE.Group {
  const g = new THREE.Group();
  const UZ = 0.75, N = 16, poz: number[] = [];
  const kesit = (t: number): number[][] => {
    const y = t * UZ;
    const egri = -0.028 * t * t; // uç sırta doğru ~3 cm sapar (%3-4)
    let w = 0.035 * (1 - 0.3 * t);
    if (t > 0.86) w *= Math.max(0, (1 - t) / 0.14) ** 0.7; // kesik uç
    const sirt = egri - w * 0.5, kenar = egri + w * 0.5, k = 0.0032 * (1 - 0.5 * t);
    return [[sirt, y, k], [sirt, y, -k], [kenar, y, 0]];
  };
  for (let i = 0; i < N; i++) {
    const a = kesit(i / N), b = kesit((i + 1) / N);
    for (let j = 0; j < 3; j++) {
      const j2 = (j + 1) % 3;
      poz.push(...a[j], ...b[j], ...b[j2], ...a[j], ...b[j2], ...a[j2]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  geo.computeVertexNormals();
  const agiz = new THREE.Mesh(geo, agizMat);
  const siper = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.075, 8), DEMIR);
  siper.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const u = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.014, 8), DEMIR);
    u.rotation.z = -s * Math.PI / 2;
    u.position.x = s * 0.0445;
    g.add(u);
  }
  const kabza = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0145, 0.12, 10), DERI);
  kabza.position.y = -0.06;
  const baslik = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.012, 10), DEMIR);
  baslik.position.y = -0.126;
  g.add(agiz, siper, kabza, baslik);
  g.position.y = 0.06; // yumruk kabzanın ortasında
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}

/** ~40 cm yuvarlak ahşap-deri kalkan: hafif kubbe, küçük yassı göbek, altın kenar. Yerel +Z dışa bakar. */
function kalkanYap(): THREE.Group {
  const g = new THREE.Group();
  const R = 0.2;
  const profil: THREE.Vector2[] = [];
  for (let i = 0; i <= 8; i++) { const r = (R * i) / 8; profil.push(new THREE.Vector2(r, 0.03 * (1 - (r / R) ** 2))); }
  for (let i = 8; i >= 0; i--) { const r = (R * i) / 8; profil.push(new THREE.Vector2(r, 0.03 * (1 - (r / R) ** 2) - 0.012)); }
  const govde = new THREE.Mesh(new THREE.LatheGeometry(profil, 28), KALKAN_DERI);
  govde.rotation.x = Math.PI / 2;
  const gobek = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.018, 18), DEMIR);
  gobek.rotation.x = Math.PI / 2;
  gobek.position.z = 0.036;
  const kenar = new THREE.Mesh(new THREE.TorusGeometry(R, 0.011, 8, 36), ALTIN);
  kenar.position.z = -0.004;
  g.add(govde, gobek, kenar);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), DEMIR);
    c.position.set(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84, 0.03 * (1 - 0.84 ** 2) + 0.001);
    g.add(c);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}

function kokSabitle(k: THREE.AnimationClip): void {
  const t = k.tracks.find((t) => t.name === 'Hips.position');
  if (!t) return;
  const v = t.values;
  for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; }
}
