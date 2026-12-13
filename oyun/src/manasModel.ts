// 8.3: Manas'ın Meshy modeli ve hareketleri (docs/teknik/8.2-manas-model-plani.md).
// Model yüklenene kadar yer tutucu kapsül görünür. Hareket zamanını kod belirler:
// her saldırıda klibin "hazırlık → çarpma → toparlanma" bölümleri oyundaki süreye eşlenir,
// böylece eldeki darbe görseli ile hasar anı aynı karede olur.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const BOY = 1.85; // m (5.3: ~7,5 baş)

/** Klipte elin en hızlı olduğu an (çarpma) ve hareketin başladığı/bittiği anlar. */
interface Bolum { bas: number; vurus: number; son: number }

export interface ManasDurum {
  hiz: number; // m/sn (yatay)
  olu: boolean;
  sersem: boolean;
  darbe: boolean; // bu kare darbe aldı
  yuvarlanma: number | null; // 0–1 ilerleme
  sarj: boolean;
  saldiri: { tur: 'hafif' | 'agir'; t: number; vurus: number; sure: number } | null;
}

type Ad = 'bekle' | 'yuru' | 'kos' | 'kesme' | 'balta' | 'yuvarlan' | 'darbe' | 'olum';
const KLIP: Record<Ad, string> = {
  bekle: 'Idle', yuru: 'Walking', kos: 'Running', kesme: 'Left_Slash', balta: 'Charged_Axe_Chop',
  yuvarlan: 'Roll_Dodge', darbe: 'Hit_Reaction', olum: 'dying_backwards',
};

export class ManasModel {
  hazir = false;
  private mixer: THREE.AnimationMixer | null = null;
  private eylem = new Map<Ad, THREE.AnimationAction>();
  private bolum = new Map<Ad, Bolum>();
  private dogalHiz = { yuru: 1.4, kos: 4 }; // m/sn; yüklenince klipten ölçülür
  private darbeT = -1; // sn, darbe tepkisi sürüyor
  private olumT = 0;

  constructor(private grup: THREE.Group) {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/manas.glb`, (g) => this.kur(g), undefined, () => { /* yer tutucu kalır */ });
  }

  private kur(g: { scene: THREE.Group; animations: THREE.AnimationClip[] }): void {
    const m = g.scene;
    const kutu = new THREE.Box3().setFromObject(m);
    const olcek = BOY / Math.max(0.01, kutu.max.y - kutu.min.y);
    m.scale.setScalar(olcek);
    m.position.y = -kutu.min.y * olcek;
    m.traverse((o) => {
      const s = o as THREE.SkinnedMesh;
      if (s.isMesh) { s.castShadow = true; s.frustumCulled = false; }
    });
    // Yer tutucu parçalar gizlenir (grup, konum ve yön için kalır).
    for (const c of this.grup.children) c.visible = false;
    this.grup.add(m);
    this.mixer = new THREE.AnimationMixer(m);
    for (const [ad, adi] of Object.entries(KLIP) as [Ad, string][]) {
      const k = g.animations.find((a) => a.name === adi);
      if (!k) continue;
      if (ad === 'yuru' || ad === 'kos') this.dogalHiz[ad] = this.kokHizi(k) * olcek || this.dogalHiz[ad];
      this.kokSabitle(k);
      const e = this.mixer.clipAction(k);
      e.play();
      e.weight = 0;
      if (ad !== 'bekle' && ad !== 'yuru' && ad !== 'kos') e.timeScale = 0; // zamanı biz veririz
      this.eylem.set(ad, e);
    }
    for (const ad of ['kesme', 'balta'] as const) { const e = this.eylem.get(ad); if (e) this.bolum.set(ad, this.bolumBul(m, e)); }
    // Yuvarlanma ve darbe: klipten ölçüldü (8.2 notu): takla 0,2–1,8 sn; irkilme ilk 1 sn.
    const yv = this.eylem.get('yuvarlan'), db = this.eylem.get('darbe');
    if (yv) this.bolum.set('yuvarlan', { bas: 0.2, vurus: 1, son: Math.min(1.8, yv.getClip().duration) });
    if (db) this.bolum.set('darbe', { bas: 0, vurus: 0.3, son: Math.min(1, db.getClip().duration) });
    this.hazir = this.eylem.has('bekle');
  }

  /** Klipteki kalça ilerlemesi (kök hareketi) / süre. */
  private kokHizi(k: THREE.AnimationClip): number {
    const t = k.tracks.find((t) => t.name === 'Hips.position');
    if (!t) return 0;
    const v = t.values, n = v.length / 3;
    return Math.hypot(v[(n - 1) * 3] - v[0], v[(n - 1) * 3 + 2] - v[2]) / Math.max(0.01, k.duration);
  }

  /** Kök hareketi kaldırılır (yeri oyun kodu belirler); yalnız yükseklik kalır. */
  private kokSabitle(k: THREE.AnimationClip): void {
    const t = k.tracks.find((t) => t.name === 'Hips.position');
    if (!t) return;
    const v = t.values;
    for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; }
  }

  /** Saldırı klibini örnekler: elin ilk kalkışı (hazırlık), en hızlı anı (çarpma) ve ilk savuruşun bitişi. */
  private bolumBul(m: THREE.Object3D, e: THREE.AnimationAction): Bolum {
    const k = e.getClip();
    const el = m.getObjectByName('RightHand');
    if (!el || !this.mixer) return { bas: 0, vurus: k.duration * 0.4, son: k.duration * 0.6 };
    for (const x of this.eylem.values()) x.weight = 0;
    e.weight = 1;
    const N = 80, poz: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      e.time = (k.duration * i) / N;
      this.mixer.update(0);
      m.updateMatrixWorld(true);
      poz.push(el.getWorldPosition(new THREE.Vector3()));
    }
    e.weight = 0;
    const hiz = poz.slice(1).map((p, i) => p.distanceTo(poz[i]));
    let en = 0;
    hiz.forEach((h, i) => { if (h > hiz[en]) en = i; });
    let bas = hiz.findIndex((h) => h > hiz[en] * 0.15);
    if (bas < 0 || bas > en) bas = en;
    let son = en;
    while (son < hiz.length - 1 && !(hiz[son] < hiz[en] * 0.25 && hiz[son + 1] >= hiz[son])) son++;
    const sn = (i: number) => (k.duration * i) / N;
    return { bas: sn(bas), vurus: sn(en + 1), son: sn(son + 1) };
  }

  private agirlik(etkin: Partial<Record<Ad, number>>, dt: number): void {
    for (const [ad, e] of this.eylem) {
      const hedef = etkin[ad] ?? 0;
      // Saldırı ve tepkiler hızlı girer (tampon 0,2 sn; geçiş daha uzun olmamalı).
      e.weight += (hedef - e.weight) * Math.min(1, dt * (hedef > e.weight ? 18 : 12));
    }
  }

  /** Oyun zamanını (0..vurus..sure) klip zamanına eşler. */
  private esle(ad: Ad, t: number, vurus: number, sure: number): void {
    const b = this.bolum.get(ad), e = this.eylem.get(ad);
    if (!b || !e) return;
    const klipT = t < vurus
      ? b.bas + (b.vurus - b.bas) * (t / Math.max(1e-3, vurus))
      : b.vurus + (b.son - b.vurus) * Math.min(1, (t - vurus) / Math.max(1e-3, sure - vurus));
    e.time = klipT;
  }

  guncelle(dt: number, d: ManasDurum): void {
    if (!this.hazir || !this.mixer) return;
    if (d.darbe && !d.olu) this.darbeT = 0;
    const etkin: Partial<Record<Ad, number>> = {};

    if (d.olu) {
      this.olumT += dt;
      const b = this.eylem.get('olum')!;
      b.time = Math.min(b.getClip().duration - 0.01, this.olumT * 1.4);
      etkin.olum = 1;
      this.agirlik(etkin, dt * 2);
      this.mixer.update(0);
      return;
    }
    this.olumT = 0;

    if (d.yuvarlanma !== null) {
      const b = this.bolum.get('yuvarlan');
      const e = this.eylem.get('yuvarlan');
      if (b && e) e.time = b.bas + (b.son - b.bas) * d.yuvarlanma;
      etkin.yuvarlan = 1;
    } else if (d.saldiri) {
      const ad: Ad = d.saldiri.tur === 'agir' ? 'balta' : 'kesme';
      this.esle(ad, d.saldiri.t, d.saldiri.vurus, d.saldiri.sure);
      etkin[ad] = 1;
    } else if (d.sarj) {
      // Ağır vuruş hazırlığı: balta kalkık bekler.
      const b = this.bolum.get('balta'), e = this.eylem.get('balta');
      if (b && e) e.time = b.bas + (b.vurus - b.bas) * 0.8;
      etkin.balta = 1;
    } else if (this.darbeT >= 0 || d.sersem) {
      const b = this.bolum.get('darbe'), e = this.eylem.get('darbe');
      if (this.darbeT >= 0) this.darbeT += dt;
      const p = d.sersem ? 0.5 + 0.15 * Math.sin(performance.now() / 120) : Math.min(1, this.darbeT / 0.45);
      if (b && e) e.time = b.bas + (b.son - b.bas) * p;
      if (this.darbeT > 0.45) this.darbeT = -1;
      etkin.darbe = 1;
    } else {
      // Yürüme–koşu karışımı: klip hızı gerçek hıza uyar (ayak kaymasın).
      const yur = this.eylem.get('yuru'), kos = this.eylem.get('kos');
      if (d.hiz < 0.2) etkin.bekle = 1;
      else {
        const k = THREE.MathUtils.clamp((d.hiz - this.dogalHiz.yuru) / Math.max(0.1, this.dogalHiz.kos - this.dogalHiz.yuru), 0, 1);
        etkin.yuru = 1 - k;
        etkin.kos = k;
        if (yur) yur.timeScale = THREE.MathUtils.clamp(d.hiz / this.dogalHiz.yuru, 0.5, 2);
        if (kos) kos.timeScale = THREE.MathUtils.clamp(d.hiz / this.dogalHiz.kos, 0.6, 1.6);
        if (yur && kos && k > 0 && k < 1) kos.time = (yur.time / yur.getClip().duration) * kos.getClip().duration; // adımlar eş
      }
    }
    this.agirlik(etkin, dt);
    this.mixer.update(dt);
  }
}
