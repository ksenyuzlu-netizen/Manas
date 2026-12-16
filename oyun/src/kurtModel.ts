// 8.4 Kurt: gerçek model (Meshy, dört ayaklı iskelet). Sürü kurtları ve önder aynı gövdeyi paylaşır;
// önder 1,3 kat iri ve açık boz dokulu (teknik sanatçı + kültür danışmanı, kullanıcı onayı).
// Klipler kurda özgüdür (Kural E.6): yürüme, koşu, dövüş bekleyişi, sıçrama başı. Yere düşüş kodla (yan yatış).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Karistirici, type Kaynak } from './bozkirModel';
import { basDondur } from './yagmaciModel';

const BOY = 1.0; // m: kulak ucuna kadar (omuz ~0,75 m)
const KLIP: Record<string, string> = {
  yuru: 'Walking',
  kos: 'Running',
  bekle: 'wolf_idle_fight',
  sicra: 'wolf_jump_start',
};
const DONGU = ['yuru', 'kos', 'bekle'];
/** Kart 12 (rig-animasyon): kliplerin ayak izinden ölçülen doğal hızı (m/sn) ve oynatma sınırları. Yürü 0,93–2,1 m/sn,
 * koşu 3,7–8 m/sn; arada (2,1–3,7) iki klip hıza göre doğrusal karışır, her biri kendi sınırında. */
const KOS_HIZ = 6.18;
const YURU_HIZ = 1.33;
const YURU_SINIR = [0.7, 1.6] as const, KOS_SINIR = [0.6, 1.3] as const;
const KARISIM = [YURU_HIZ * YURU_SINIR[1], KOS_HIZ * KOS_SINIR[0]] as const;
const YURU_ESIK = 0.35, DUR_ESIK = 0.25;
/** Yan yatınca gövdenin yerden kalkması (m, önder ölçeği hariç): gövdenin yarı genişliği. */
export const KURT_YAN_YUKSEK = 0.13;

let kaynak: Promise<Kaynak> | null = null;
let onderDoku: THREE.Texture | null = null;

function yukle(): Promise<Kaynak> {
  kaynak ??= new Promise<Kaynak>((coz, red) => {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/kurt.glb`, (g) => {
      const m = g.scene;
      const kutu = new THREE.Box3().setFromObject(m);
      const o = BOY / Math.max(0.01, kutu.max.y - kutu.min.y);
      m.scale.setScalar(o);
      m.position.y = -kutu.min.y * o;
      m.updateMatrixWorld(true);
      // Kök kemiği yatayda sabitlenir: kurdu oyun yürütür (dikey sıçrama/yere yatış klipte kalır).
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

/** Kart 13: Three.js yüklerken kemik adlarındaki noktayı siler ('rearLwr.L' → 'rearLwrL'); Meshy adıyla aranır. */
function kemik(m: THREE.Object3D, ad: string): THREE.Object3D | undefined {
  return m.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(ad));
}

const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _c = new THREE.Quaternion();
const _u = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
/** Kemiği dünya ekseni çevresinde döndürür (klip pozunun üstüne, o kare için). */
function dunyadaDondur(b: THREE.Object3D, eksen: THREE.Vector3, aci: number): void {
  if (!b.parent || Math.abs(aci) < 1e-4) return;
  _a.setFromAxisAngle(eksen, aci);
  b.parent.getWorldQuaternion(_b);
  b.getWorldQuaternion(_c).premultiply(_a);
  b.quaternion.copy(_b.invert().multiply(_c));
  b.updateMatrixWorld(true);
}

export interface KurtDurumu {
  durum: string;
  t: number;
  hiz: number; // m/sn yatay
  /** Kart 11: bakılan yön ile gövde arasında kalan açı (rad); boyun ve kafa alır. */
  bas?: number;
  uyariOran: number; // 0..1
  atilOran: number; // 0..1
  onder: boolean;
  parlama: number;
}

export class KurtModel {
  hazir = false;
  private k: Karistirici | null = null;
  private kuyruk: THREE.Object3D[] = [];
  private kulak: THREE.Object3D[] = [];
  private kacisW = 0;
  private yatW = 0;
  private yuruyor = false;
  private bas = 0;
  private basKemik: THREE.Object3D[] | null = null;
  private yatis: [THREE.Object3D, 'x' | 'z', number][] = [];

  /** faz (0–1, Kart 07): döngü kliplerini kaydırır; sürüdeki kurtlar aynı anda aynı adımı atmasın. */
  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[], onder: boolean, faz = 0) {
    yukle().then((kn) => {
      this.k = new Karistirici(kn, kap, yerTutucu, DONGU);
      this.k.guncelle(faz * 1.2, 'bekle', null, 0); // Kart 07: döngüler (yürü, koş, bekle) faz kadar ileri sarılır
      for (const ad of ['tail1', 'tail2', 'tail_03']) { const b = kemik(this.k.m, ad); if (b) this.kuyruk.push(b); }
      for (const ad of ['ear.L_01', 'ear.R_01']) { const b = kemik(this.k.m, ad); if (b) this.kulak.push(b); }
      // Yan yatış (kurt +X yanı üstte kalır, yer modelin −X yönünde): [kemik, model ekseni, derece], ebeveynden çocuğa.
      const D: [string, 'x' | 'z', number][] = [
        ['frontUpr.L', 'z', -18], ['rearLeg.L_01', 'z', -18], ['frontUpr.R', 'z', -4], ['rearLeg.R_01', 'z', -4],
        ['frontLwr.L', 'x', 15], ['frontLwr.R', 'x', 15], ['rearLeg.L_01', 'x', -12], ['rearLeg.R_01', 'x', 20],
        ['rearLwr.L', 'x', 15], ['rearLwr.R', 'x', 15],
        ['neck_01', 'z', -12], ['head', 'z', -8], ['tail1', 'z', -25],
      ];
      for (const [ad, e, a] of D) { const b = kemik(this.k.m, ad); if (b) this.yatis.push([b, e, THREE.MathUtils.degToRad(a)]); }
      if (import.meta.env.DEV && (this.yatis.length < D.length || this.kulak.length < 2)) console.warn('Kart 13: kurt yatış/kulak kemiği eksik');
      if (onder) {
        onderDoku ??= new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}modeller/kurt_onder.jpg`, (d) => {
          d.flipY = false;
          d.colorSpace = THREE.SRGBColorSpace;
          d.needsUpdate = true;
        });
        this.k.m.traverse((o) => {
          const s = o as THREE.Mesh;
          if (s.isMesh) (s.material as THREE.MeshStandardMaterial).map = onderDoku;
        });
      }
      this.hazir = true;
    }).catch(() => { /* model yoksa yer tutucu kalır */ });
  }

  guncelle(dt: number, d: KurtDurumu): void {
    const k = this.k;
    if (!k) return;
    let hedef: string | Record<string, number> = 'bekle';
    let tek: { ad: string; zaman: number; ani?: boolean } | null = null;
    const agir = d.onder ? 0.85 : 1; // önder ağır başlı
    switch (d.durum) {
      case 'yaklas':
      case 'dolas':
      case 'kacis':
      case 'bos':
      case 'farkEtti':
      case 'bekle':
        // Kart 12 (rig-animasyon): 0,25 altı duruş, 0,35 üstü hareket (histerezis); hareket ederken bekleme klibinde kalmaz.
        this.yuruyor = this.yuruyor ? d.hiz >= DUR_ESIK : d.hiz > YURU_ESIK;
        if (this.yuruyor) {
          k.hizAyarla('yuru', THREE.MathUtils.clamp(d.hiz / YURU_HIZ, YURU_SINIR[0], YURU_SINIR[1]));
          k.hizAyarla('kos', THREE.MathUtils.clamp(d.hiz / KOS_HIZ, KOS_SINIR[0], KOS_SINIR[1]));
          const w = THREE.MathUtils.clamp((d.hiz - KARISIM[0]) / (KARISIM[1] - KARISIM[0]), 0, 1);
          hedef = { yuru: 1 - w, kos: w };
        } else k.hizAyarla('bekle', d.durum === 'bos' ? 0.5 * agir : agir);
        break;
      case 'uyari':
        // Dövüş bekleyişi yavaşlar, gerilir (sıçrama klibinin ilk karesi zaten havalanıyor); uyarıyı işaret taşır.
        k.hizAyarla('bekle', agir * (1 - 0.8 * d.uyariOran));
        break;
      case 'atil':
        tek = { ad: 'sicra', zaman: 0.02 + d.atilOran * (k.sure('sicra') - 0.03), ani: true };
        break;
      case 'yerde':
      case 'olu':
        // Yan yatış kurt.ts'de gövdeyi döndürerek yapılır; burada iskeletin dinlenme pozu (bacaklar paralel)
        // ve aşağıdaki yatış düzeltmeleri. Ölüm klibi (wolf_dead) sıçrayıp sırtüstü düşüyor: görsel denetçi RET.
        hedef = 'yok';
        break;
      default:
        k.hizAyarla('bekle', d.durum === 'bos' ? 0.5 * agir : agir);
    }
    k.guncelle(dt, hedef, tek, d.parlama);
    // Kart 11: boyun ve kafa gövdeden önce döner (toplam ±45°, yarı yarıya); sıçrarken ve yerdeyken söner.
    const basHedef = tek || hedef === 'yok' ? 0 : (d.bas ?? 0);
    this.bas += (basHedef - this.bas) * Math.min(1, dt * 12);
    const b = THREE.MathUtils.clamp(this.bas, -Math.PI / 4, Math.PI / 4) * 0.5;
    if (!this.basKemik) {
      this.basKemik = ['neck_01', 'head'].map((ad) => kemik(k.m, ad)).filter((o): o is THREE.Object3D => !!o);
      if (import.meta.env.DEV && this.basKemik.length < 2) console.warn('Kart 11: kurt boyun/kafa kemiği bulunamadı');
    }
    if (Math.abs(b) > 1e-4) for (const o of this.basKemik) basDondur(o, b);
    // Yatış düzeltmesi: üstteki bacaklar yere iner, eklemler hafif bükük, baş ve kuyruk yerde.
    this.yatW += ((d.durum === 'yerde' || d.durum === 'olu' ? 1 : 0) - this.yatW) * Math.min(1, dt * 8);
    if (this.yatW > 0.01) {
      k.m.updateMatrixWorld(true);
      k.m.getWorldQuaternion(_a);
      const ex = _u.set(1, 0, 0).applyQuaternion(_a).clone(), ez = _v.set(0, 0, 1).applyQuaternion(_a).clone();
      for (const [b, e, a] of this.yatis) dunyadaDondur(b, e === 'x' ? ex : ez, a * this.yatW);
    }
    // Kaçış: kuyruk aşağı, kulaklar geride (çekilen kurt; Wikipedia "Wolf", Communication).
    this.kacisW += ((d.durum === 'kacis' ? 1 : 0) - this.kacisW) * Math.min(1, dt * 6);
    if (this.kacisW > 0.01 && this.kuyruk.length === 3) {
      k.m.updateMatrixWorld(true);
      const sag = _u.set(1, 0, 0).applyQuaternion(k.m.getWorldQuaternion(_a)).normalize();
      const [k1, k2, k3] = this.kuyruk;
      const yon = k3.getWorldPosition(_v).sub(k1.getWorldPosition(_w)).normalize();
      const ileri = _w.set(0, 0, 1).applyQuaternion(k.m.getWorldQuaternion(_a));
      // Kuyruk geriye bakıyor: yükselme açısı = yukarı bileşen / geri bileşen.
      const yuks = Math.atan2(yon.y, -yon.dot(ileri));
      const hedefAci = THREE.MathUtils.degToRad(-50);
      dunyadaDondur(k1, sag, -(yuks - hedefAci) * this.kacisW);
      dunyadaDondur(k2, sag, THREE.MathUtils.degToRad(-12) * this.kacisW);
      dunyadaDondur(k3, sag, THREE.MathUtils.degToRad(-12) * this.kacisW);
      for (const b of this.kulak) dunyadaDondur(b, sag, THREE.MathUtils.degToRad(-40) * this.kacisW);
    }
  }
}
