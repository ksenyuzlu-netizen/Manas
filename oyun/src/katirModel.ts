// Kart 21: Malgun'un boz katırı, gerçek model (Meshy multi-image-to-3d, dört ayaklı iskelet, 8000 üçgen).
// Klipler katıra özgüdür (Kural E.6): katir_yuru (kütüphane Horse-Walk), katir_kos (iskeletle gelen koşu),
// katir_bekle (kütüphane Horse-Idle01). Şahlanma, sendeleme, ürkme ve yan yatış kodla (kütüphanede at şahlanması ve ölümü yok).
import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Karistirici, type Kaynak } from './bozkirModel';

/** Omuz 2,6 m (Kart 20 §3, iskelet-animasyon); modelde omuz/boy = 1,03/1,6 → kulak ucu ~4,04 m. */
export const KATIR_OMUZ = 2.6;
const BOY = KATIR_OMUZ * (1.6 / 1.03);
const KLIP: Record<string, string> = { yuru: 'katir_yuru', kos: 'katir_kos', bekle: 'katir_bekle' };
const DONGU = ['yuru', 'kos', 'bekle'];
/**
 * Kart 21 (rig-animasyon): ayak izinden ölçülen doğal hız, oyun ölçeğinde (m/sn) ve oynatma sınırları.
 * Yürü (Horse-Walk): duruş fazı 1,08–1,6 m/sn (1,6 m model) × 2,52 → 3,25. Koşu: ~11 × 2,52 → 27,7; 12 m/sn için 0,43.
 * Eşik ±%30 (rig-animasyon); koşu sınırı 0,4–1,3 (büyük hayvanın adım sıklığı düşük), yürü 0,7–1,6.
 */
export const KATIR_YURU_HIZ = 3.25;
export const KATIR_KOS_HIZ = 27.7;
export const KATIR_YURU_SINIR = [0.7, 1.6] as const;
export const KATIR_KOS_SINIR = [0.4, 1.3] as const;
/** Yan yatınca gövdenin yerden kalkması (m): gövdenin yarı genişliği (model 0,58 m eninin yarısı × ölçek). */
const YAN_YUKSEK = 0.73;

let kaynak: Promise<Kaynak> | null = null;
let arkaZ = -1.6; // arka toynakların z'si (şahlanma ekseni), yüklenince ölçülür

function yukle(): Promise<Kaynak> {
  kaynak ??= new Promise<Kaynak>((coz, red) => {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/katir.glb`, (g) => {
      const m = g.scene;
      const kutu = new THREE.Box3().setFromObject(m);
      const o = BOY / Math.max(0.01, kutu.max.y - kutu.min.y);
      m.scale.setScalar(o);
      m.position.y = -kutu.min.y * o;
      m.updateMatrixWorld(true);
      const toynak = m.getObjectByName('rearToeL');
      if (toynak) arkaZ = toynak.getWorldPosition(new THREE.Vector3()).z;
      // Kök kemiği yatayda sabit: katırı oyun yürütür.
      const dinlenme = m.getObjectByName('root')?.position;
      const klipler = new Map<string, THREE.AnimationClip>();
      for (const [ad, adi] of Object.entries(KLIP)) {
        const k = g.animations.find((a) => a.name === adi);
        if (!k) continue;
        const t = k.tracks.find((t) => t.name === 'root.position');
        if (t && dinlenme) for (let i = 0; i < t.values.length; i += 3) { t.values[i] = dinlenme.x; t.values[i + 2] = dinlenme.z; }
        klipler.set(ad, k);
      }
      coz({ sahne: m, klipler });
    }, undefined, red);
  });
  return kaynak;
}

export interface KatirGorunus {
  durum: string;
  t: number;
  hiz: number; // m/sn yatay
  sahlan: number; // 0..1 şahlanma yüksekliği
  yatis: number; // 0..1 yan yatış
  parlama: number;
}

const _q = new THREE.Quaternion(), _a = new THREE.Quaternion(), _b = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const _e = new THREE.Vector3();
/** Kemiği dünya ekseni çevresinde döndürür (klip pozunun üstüne, o kare için). */
function dunyadaDondur(b: THREE.Object3D, eksen: THREE.Vector3, aci: number): void {
  if (!b.parent || Math.abs(aci) < 1e-4) return;
  _q.setFromAxisAngle(eksen, aci);
  b.parent.getWorldQuaternion(_a);
  b.getWorldQuaternion(_b).premultiply(_q);
  b.quaternion.copy(_a.invert().multiply(_b));
  b.updateMatrixWorld(true);
}

export class KatirModel {
  hazir = false;
  private k: Karistirici | null = null;
  /** Şahlanma ekseni (arka toynaklar) ve yan yatış için ara gruplar. */
  private eksen = new THREE.Group();
  private ic = new THREE.Group();
  private kuyruk: [THREE.Object3D, THREE.Quaternion][] = [];
  private boyun: THREE.Object3D[] = [];
  private yuruyor = false;
  private onBacak: [THREE.Object3D, number][] = [];
  private faz = Math.random() * 10;

  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    kap.add(this.eksen);
    this.eksen.add(this.ic);
    yukle().then((kn) => {
      this.k = new Karistirici(kn, this.ic, yerTutucu, DONGU);
      this.eksen.position.z = arkaZ;
      this.ic.position.z = -arkaZ;
      const ad = (a: string) => this.k!.m.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(a));
      // Kuyruk (rig-animasyon): klipte dümdüz kalkık; her kare bağlama duruşuna %80 yaklaştırılır (sarkık at kuyruğu).
      for (const a of ['tail1', 'tail_02', 'tail2', 'tail3', 'tail4', 'tail_06', 'tail_07']) { const b = ad(a); if (b) this.kuyruk.push([b, b.quaternion.clone()]); }
      for (const a of ['neck_01', 'neck1', 'head']) { const b = ad(a); if (b) this.boyun.push(b); }
      // Şahlanma (rig-animasyon): ön bacaklar katlanır (üst kemik öne-yukarı, alt kemik geri).
      for (const [a, aci] of [['frontUprL', 1], ['frontUprR', 1], ['frontLwrL', -1], ['frontLwrR', -1]] as const) { const b = ad(a); if (b) this.onBacak.push([b, aci]); }
      if (import.meta.env.DEV && (this.kuyruk.length < 7 || this.boyun.length < 3)) console.warn('Kart 21: katır kuyruk/boyun kemiği eksik');
      this.hazir = true;
    }).catch(() => { /* model yoksa yer tutucu kalır */ });
  }

  guncelle(dt: number, d: KatirGorunus): void {
    const k = this.k;
    if (!k) return;
    let hedef: string | Record<string, number> = 'bekle';
    const yuru = (h: number) => {
      k.hizAyarla('yuru', THREE.MathUtils.clamp(h / KATIR_YURU_HIZ, KATIR_YURU_SINIR[0], KATIR_YURU_SINIR[1]));
      k.hizAyarla('kos', THREE.MathUtils.clamp(h / KATIR_KOS_HIZ, KATIR_KOS_SINIR[0], KATIR_KOS_SINIR[1]));
      // Yürü ile koşu arası: yürü sınırının üstünden koşu sınırının altına doğrusal karışım.
      const a = KATIR_YURU_HIZ * KATIR_YURU_SINIR[1], b = KATIR_KOS_HIZ * KATIR_KOS_SINIR[0];
      const w = THREE.MathUtils.clamp((h - a) / (b - a), 0, 1);
      return { yuru: 1 - w, kos: w };
    };
    switch (d.durum) {
      case 'yavasla':
        // Kart 21: yavaşlarken koşu klibi hızla birlikte yavaşlar (alt sınır yok; ayak kaymasın), 2 m/sn altında durur.
        if (d.hiz > 2) { k.hizAyarla('kos', Math.max(0.08, d.hiz / KATIR_KOS_HIZ)); hedef = 'kos'; }
        else k.hizAyarla('bekle', 1);
        break;
      case 'gelis': case 'hucum': case 'donus': case 'sendele':
        this.yuruyor = this.yuruyor ? d.hiz >= 0.25 : d.hiz > 0.35;
        if (this.yuruyor) hedef = yuru(d.hiz);
        else k.hizAyarla('bekle', 1);
        break;
      case 'uyari':
        k.hizAyarla('bekle', 0.6);
        break;
      case 'yerde':
        hedef = 'yok'; // yan yatış: bağlama duruşu (bacaklar düz), gövde kap ile döner
        break;
      default:
        k.hizAyarla('bekle', 1);
    }
    k.guncelle(dt, hedef, null, d.parlama);
    // Kuyruk sarkık; sendelerken ve beklerken hafif sallanır.
    const sn = oyunSaati() / 1000 + this.faz;
    for (const [i, [b, q0]] of this.kuyruk.entries()) {
      b.quaternion.slerp(q0, 0.8);
      if (i >= 2 && i <= 4) b.quaternion.multiply(_q.setFromAxisAngle(Z, 0.09 * Math.sin(sn * 2.1 + i)));
    }
    // Şahlanma: gövde arka toynak ekseninde kalkar (52°; görsel denetçi: gerçekte 45–70°); boyun ve baş geriye atılır.
    const s = d.sahlan;
    this.eksen.rotation.x = -THREE.MathUtils.degToRad(52) * s;
    if (s > 0.01) {
      for (const b of this.boyun) b.quaternion.multiply(_q.setFromAxisAngle(X, -0.25 * s));
      this.ic.updateMatrixWorld(true);
      const sag = _e.set(1, 0, 0).transformDirection(this.ic.matrixWorld);
      for (const [b, y] of this.onBacak) dunyadaDondur(b, sag, -y * THREE.MathUtils.degToRad(y > 0 ? 50 : 90) * s);
    }
    // Sendele: baş sallanır, gövde yalpalar.
    const sendele = d.durum === 'sendele' ? Math.min(1, d.t / 0.3) * Math.min(1, Math.max(0, 2 - d.t) / 0.3) : 0;
    this.eksen.rotation.z = 0.07 * sendele * Math.sin(sn * 5);
    if (sendele > 0) for (const b of this.boyun) b.quaternion.multiply(_q.setFromAxisAngle(Z, 0.12 * sendele * Math.sin(sn * 3.3)));
    // Yan yatış (#91 kaçmaz; kan yok): +X yanı üstte, gövde yarı genişliği kadar yerden.
    const y = d.yatis;
    this.ic.rotation.z = (Math.PI / 2) * y;
    this.ic.position.y = YAN_YUKSEK * Math.sin(y * Math.PI / 2);
  }
}
