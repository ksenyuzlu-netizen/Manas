// 8.4: yağmacı gövdesini paylaşan düşmanlar (okçu, gözcü) için ortak yükleme ve hareket karıştırma.
// Her tür kendi dosyasını (kendi dokusu ve klipleri, Kural E.6) bir kez yükler; her düşman iskeletiyle kopyalanır.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as iskeletliKopya } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { yumrukYap } from './manasModel';

/** Yağmacı gövdesinin eli (kemik uzayı, ~1 cm). Sol el aynalıdır. */
export const BOZKIR_EL = { eklem: 10.8, basUst: 12.5, basY: 6, parmakZ: -0.8 };
const YUMRUK_R = 2.6, PARMAK_X = 1.4, SAP_Z = 0.2;
/** Kart 12 (rig-animasyon, Kart 11'deki gibi): döngü klipleri arası doğrusal çapraz geçiş süresi (sn). */
const GECIS = 0.14; // Kart 13 (rig-animasyon): 0,2 → 0,14 sn (kalkış geçişi kısalsın; 0,14 altına inilmez)

export interface Kaynak { sahne: THREE.Group; klipler: Map<string, THREE.AnimationClip> }
const onbellek = new Map<string, Promise<Kaynak>>();

/** Dosyayı bir kez yükler: boy ölçeği, yumruklar (ortak geometri), kök hareketi sabitleme. */
export function ortakYukle(dosya: string, boy: number, klipAdlari: Record<string, string>, eller: { sag?: boolean; sol?: boolean }): Promise<Kaynak> {
  const var_ = onbellek.get(dosya);
  if (var_) return var_;
  const p = new Promise<Kaynak>((coz, red) => {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/${dosya}`, (g) => {
      const m = g.scene;
      const kutu = new THREE.Box3().setFromObject(m);
      const o = boy / Math.max(0.01, kutu.max.y - kutu.min.y);
      m.scale.setScalar(o);
      m.position.y = -kutu.min.y * o;
      m.updateMatrixWorld(true);
      const sag = m.getObjectByName('RightHand'), sol = m.getObjectByName('LeftHand');
      if (eller.sag && sag) yumrukYap(m, sag, BOZKIR_EL);
      if (eller.sol && sol) yumrukYap(m, sol, { ...BOZKIR_EL, ayna: true });
      const klipler = new Map<string, THREE.AnimationClip>();
      const kalca = m.getObjectByName('Hips')?.position;
      for (const [ad, adi] of Object.entries(klipAdlari)) {
        const k = g.animations.find((a) => a.name === adi);
        if (!k) continue;
        kokSabitle(k, kalca);
        klipler.set(ad, k);
      }
      coz({ sahne: m, klipler });
    }, undefined, red);
  });
  onbellek.set(dosya, p);
  return p;
}

/** Kalçanın yatay konumu dinlenme duruşuna sabitlenir (kök hareketi oyundan gelir). */
function kokSabitle(k: THREE.AnimationClip, dinlenme?: THREE.Vector3): void {
  const t = k.tracks.find((t) => t.name === 'Hips.position');
  if (!t) return;
  const v = t.values;
  const x = dinlenme ? dinlenme.x : v[0], z = dinlenme ? dinlenme.z : v[2];
  for (let i = 0; i < v.length; i += 3) { v[i] = x; v[i + 2] = z; }
}

/** Yumruğun içine bir kap koyar: kabın +Y ekseni sapın yönü (yumruğun içinden geçer). */
export function eleTak(m: THREE.Object3D, kemik: string, nesne: THREE.Object3D, sol = false): void {
  const el = m.getObjectByName(kemik);
  if (!el) return;
  const kap = new THREE.Group();
  const A = sol ? -1 : 1;
  kap.position.set(A * (PARMAK_X - YUMRUK_R), BOZKIR_EL.eklem, SAP_Z);
  kap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, A, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(A, 0, 0)));
  m.updateMatrixWorld(true);
  kap.scale.setScalar(1 / el.getWorldScale(new THREE.Vector3()).x);
  kap.add(nesne);
  el.add(kap);
}

/** Bir kemiğe metre ölçeğinde bağlı kap (başlık, sadak gibi). */
export function kemigeTak(m: THREE.Object3D, kemik: string, nesne: THREE.Object3D): void {
  const b = m.getObjectByName(kemik);
  if (!b) return;
  m.updateMatrixWorld(true);
  const kap = new THREE.Group();
  kap.scale.setScalar(1 / b.getWorldScale(new THREE.Vector3()).x);
  kap.add(nesne);
  b.add(kap);
}

/** Kopya + karıştırıcı: döngü klipleri ağırlıkla geçer, tek seferlikler zamanı durumdan alır. */
export class Karistirici {
  readonly m: THREE.Group;
  private mixer: THREE.AnimationMixer;
  private eylem = new Map<string, THREE.AnimationAction>();
  private agirlik = new Map<string, number>();
  private hedefOnce = new Map<string, number>();
  private malzemeler: THREE.MeshStandardMaterial[] = [];

  constructor(k: Kaynak, kap: THREE.Group, yerTutucu: THREE.Object3D[], dongu: string[]) {
    this.m = iskeletliKopya(k.sahne) as THREE.Group;
    this.m.traverse((o) => {
      const s = o as THREE.Mesh;
      if (!s.isMesh) return;
      s.castShadow = true;
      s.frustumCulled = false;
      const mat = (s.material as THREE.MeshStandardMaterial).clone();
      mat.emissive = new THREE.Color(0xffffff);
      mat.emissiveIntensity = 0;
      s.material = mat;
      this.malzemeler.push(mat);
    });
    for (const o of yerTutucu) o.visible = false;
    kap.add(this.m);
    this.mixer = new THREE.AnimationMixer(this.m);
    for (const [ad, klip] of k.klipler) {
      const e = this.mixer.clipAction(klip);
      e.play();
      e.weight = 0;
      if (!dongu.includes(ad)) e.timeScale = 0;
      this.eylem.set(ad, e);
    }
  }

  /** Kliplerin ağırlığıyla ortalama (ör. klibe özgü dönüş düzeltmesi). */
  ortalama(degerler: Record<string, number>): number {
    let t = 0, w = 0;
    for (const [ad, a] of this.agirlik) { t += (degerler[ad] ?? 0) * a; w += a; }
    return w > 0.001 ? t / w : 0;
  }

  sure(ad: string): number { return this.eylem.get(ad)?.getClip().duration ?? 1; }
  hizAyarla(ad: string, h: number): void { const e = this.eylem.get(ad); if (e) e.timeScale = h; }

  /** hedef: döngü klibi ya da (Kart 12) klip → ağırlık karışımı; tek: zamanı verilen klip (ani: ağırlık hemen 1). */
  guncelle(dt: number, hedef: string | Record<string, number>, tek: { ad: string; zaman: number; ani?: boolean } | null, parlama: number): void {
    const hiz = Math.min(1, dt * 10);
    const dogrusal = dt / GECIS; // Kart 12: döngüler arası doğrusal çapraz geçiş (yağmacıdaki gibi, Kart 11)
    for (const [ad, e] of this.eylem) {
      const h = tek ? (ad === tek.ad ? 1 : 0) : typeof hedef === 'string' ? (ad === hedef ? 1 : 0) : (hedef[ad] ?? 0);
      let w0 = this.agirlik.get(ad) ?? 0;
      // Kart 12: hıza göre karışımda (kurt yürü↔koşu) ağırlık hedefin değişimini hemen izler; hız zaten ivmeyle sürekli,
      // gecikme ayak kaydırır. Kalan fark (klip seti değişince) doğrusal söner.
      if (!tek && typeof hedef !== 'string' && ad in hedef && this.hedefOnce.has(ad)) w0 = THREE.MathUtils.clamp(w0 + h - this.hedefOnce.get(ad)!, 0, 1);
      // Tek seferlik klipler bugünkü hızlı girişte kalır (E.2: uyarı/saldırı zamanlaması değişmez).
      const w = tek && tek.ani && ad === tek.ad ? 1
        : tek ? w0 + (h - w0) * hiz
        : w0 + Math.max(-dogrusal, Math.min(dogrusal, h - w0));
      this.agirlik.set(ad, w);
      e.weight = w;
      if (!tek && typeof hedef !== 'string' && ad in hedef) this.hedefOnce.set(ad, h); else this.hedefOnce.delete(ad);
    }
    if (tek) { const e = this.eylem.get(tek.ad); if (e) e.time = Math.min(tek.zaman, e.getClip().duration - 0.01); }
    for (const m of this.malzemeler) m.emissiveIntensity = parlama * 0.5;
    this.mixer.update(dt);
  }
}

/** Analitik iki kemikli IK (dünya uzayında): omuz, dirsek, bilek; bilek hedefe gider, dirsek doğal yönünü korur. */
export function ikiKemikIK(omuz: THREE.Object3D, dirsek: THREE.Object3D, bilek: THREE.Object3D, hedef: THREE.Vector3): void {
  const S = omuz.getWorldPosition(new THREE.Vector3());
  const E = dirsek.getWorldPosition(new THREE.Vector3());
  const H = bilek.getWorldPosition(new THREE.Vector3());
  const a = S.distanceTo(E), b = E.distanceTo(H);
  const st = new THREE.Vector3().subVectors(hedef, S);
  const c = THREE.MathUtils.clamp(st.length(), Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const n = st.normalize();
  const kutup = new THREE.Vector3().subVectors(E, S);
  kutup.addScaledVector(n, -kutup.dot(n));
  if (kutup.lengthSq() < 1e-6) kutup.set(0, -1, 0).addScaledVector(n, -n.y);
  kutup.normalize();
  const cosA = THREE.MathUtils.clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1);
  const E2 = S.clone().addScaledVector(n, a * cosA).addScaledVector(kutup, a * Math.sqrt(1 - cosA * cosA));
  kemikDondur(omuz, new THREE.Vector3().subVectors(E, S).normalize(), new THREE.Vector3().subVectors(E2, S).normalize());
  omuz.updateMatrixWorld(true);
  const E3 = dirsek.getWorldPosition(new THREE.Vector3());
  const H3 = bilek.getWorldPosition(new THREE.Vector3());
  const T = S.clone().addScaledVector(n, c);
  kemikDondur(dirsek, new THREE.Vector3().subVectors(H3, E3).normalize(), new THREE.Vector3().subVectors(T, E3).normalize());
  dirsek.updateMatrixWorld(true);
}

/** Kemiği dünya uzayında 'once' yönünü 'sonra' yönüne çevirecek kadar döndürür. */
function kemikDondur(kemik: THREE.Object3D, once: THREE.Vector3, sonra: THREE.Vector3): void {
  const dq = new THREE.Quaternion().setFromUnitVectors(once, sonra);
  const kq = kemik.getWorldQuaternion(new THREE.Quaternion());
  const ebeveyn = kemik.parent ? kemik.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
  kemik.quaternion.copy(ebeveyn.invert().multiply(dq).multiply(kq));
}
