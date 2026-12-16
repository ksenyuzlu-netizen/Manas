// 8.4: gözcü (karar #72): yağmacı gövdesi, koyu mavimsi gri kaftan, kürk börk; sağ elde kısa mızrak, sol elde boynuz boru.
// Hareketleri kendine ait (Kural E.6). Alarmda boruyu ağzına kaldırır (Stand_and_Drink'in kaldırma bölümü).
import * as THREE from 'three';
import { ortakYukle, eleTak, kemigeTak, Karistirici, type Kaynak } from './bozkirModel';

const KLIP = {
  yuru: 'Walk_Slowly_and_Look_Around', durak: 'Long_Breathe_and_Look_Around', supheli: 'Walking_Scan_with_Sudden_Look_Back',
  ara: 'Torch_Look_Around', boru: 'Stand_and_Drink', sarsil: 'Hit_Reaction_to_Waist',
  olum: 'Shot_and_Fall_Forward', bogul: 'Strangled_and_Fall_Forward',
  tara: 'Axe_Breathe_and_Look_Around', // Kart 13: şüpheli/tetikte yerinde durup tarama (yürüme klibi yerinde oynuyordu)
};
const DONGU = ['yuru', 'durak', 'supheli', 'ara', 'tara'];
/** Stand_and_Drink: elin ağza kalkışı (sn). */
const KALDIR = [1.5, 3.0]; // 3.0'da ağızlık ağızda (yakın çekimle seçildi)
/** Kart 12 (rig-animasyon): yürüme klibinin ayak izinden ölçülen doğal hızı (m/sn, kırpılmış döngü) ve oynatma sınırı.
 * Eski 1,0 sabiti yanlıştı (ölçülen ~0,3): devriyede ayaklar gövdeden 3,6 kat yavaş kalıyor, gözcü "kayıyordu". */
const DOGAL_YURU = 0.3;
const YURU_HIZ = [0.7, 3] as const;
/** Kart 12: aramada (1,5 m/sn) gözcünün kendi tarayarak yürüme klibi (ölçülen 0,66 m/sn); yavaş devriye klibi 3×'e sığmıyor. */
const DOGAL_ARA = 0.66;
/** Walk_Slowly_and_Look_Around başında ~2,2 sn ve sonunda ~1,3 sn ayakta durur: döngü yalnız yürüyen bölüm (aynı pozda
 * birleşen iki an, ayak izinden seçildi). */
const YURU_DONGU = [2.18, 22.51] as const;
/** Kart 12: hareket eşiği (0,35 üstü yürür, 0,25 altına inince durur). */
const YURU_ESIK = 0.35, DUR_ESIK = 0.25;

function kirp(k: THREE.AnimationClip, bas: number, son: number): THREE.AnimationClip {
  const c = k.clone();
  for (const t of c.tracks) { t.trim(bas, son); t.shift(-bas); }
  c.duration = son - bas;
  return c;
}

const AGAC = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.85 });
const DEMIR = new THREE.MeshStandardMaterial({ color: 0x6f7176, metalness: 0.75, roughness: 0.45 });
const BOYNUZ = new THREE.MeshStandardMaterial({ color: 0xcdb48a, roughness: 0.55 });
const BOYNUZ_UC = new THREE.MeshStandardMaterial({ color: 0x3a2e22, roughness: 0.6 });
const KURK = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });

/** Kısa mızrak: 1.9 m sap, yaprak biçimli demir uç. +Y ucuna doğru; el sapın alt üçte birinde. */
function mizrakYap(): THREE.Group {
  const g = new THREE.Group();
  const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.9, 6), AGAC);
  g.add(sap);
  const uc = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), DEMIR);
  uc.scale.set(0.028, 0.13, 0.008);
  uc.position.y = 1.05;
  g.add(uc);
  const bilezik = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6), DEMIR);
  bilezik.position.y = 0.93;
  g.add(bilezik);
  g.position.y = 0.35;
  return g;
}

/** Boynuz boru: ağızlık başparmak tarafında (+Y), kıvrık gövde serçe parmak tarafına (−Y) açılır. */
function boruYap(): THREE.Group {
  const g = new THREE.Group();
  const noktalar = [0, 1, 2, 3, 4, 5, 6].map((i) => new THREE.Vector3(0, 0.06 - i * 0.065, 0.012 * i * i));
  const egri = new THREE.CatmullRomCurve3(noktalar);
  const geo = new THREE.TubeGeometry(egri, 20, 1, 8);
  // Yarıçap ağızlıktan ağza doğru genişler.
  const p = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const u = Math.floor(i / 9) / 20;
    egri.getPoint(u, c);
    v.fromBufferAttribute(p, i).sub(c).multiplyScalar(0.012 + 0.05 * u * u).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, BOYNUZ));
  const agiz = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.04, 8), BOYNUZ_UC);
  agiz.position.y = 0.07;
  g.add(agiz);
  return g;
}

/** Kürk börk: miğfer dokusu kürk rengine boyandı; alt kenara kalın kürk kenar. Baş kemiği uzayında, metre. */
function borkYap(): THREE.Group {
  const g = new THREE.Group();
  const kenar = new THREE.Mesh(new THREE.TorusGeometry(0.097, 0.03, 8, 20), KURK);
  kenar.rotation.x = Math.PI / 2;
  kenar.scale.set(1, 1.15, 1);
  g.add(kenar);
  return g;
}

let kaynak: Promise<Kaynak> | null = null;

export type GozcuDurum = 'devriye' | 'supheli' | 'ariyor' | 'alarm' | 'tetik' | 'sarsildi' | 'olu';
/** Börkün baş kemiğine göre yeri (metre); denetimde ayarlanır. */
export const BORK_YER = { y: 0.125, z: 0.012 };

export class GozcuModel {
  hazir = false;
  private k: Karistirici | null = null;
  private eldeBoru: THREE.Object3D | null = null;
  private beldeBoru: THREE.Object3D | null = null;
  private mizrak: THREE.Object3D | null = null;
  private mizrakYeri: { ana: THREE.Object3D; m: THREE.Matrix4 } | null = null;
  private yuruyor = false;
  private kapTemel: { p: THREE.Vector3; q: THREE.Quaternion } | null = null;
  private dusen: { hiz: number; hedef: THREE.Quaternion; yer: THREE.Vector3 } | null = null;

  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    kaynak ??= ortakYukle('gozcu.glb', 1.75, KLIP, { sag: true, sol: true }).then((k) => {
      const y = k.klipler.get('yuru');
      if (y) k.klipler.set('yuru', kirp(y, YURU_DONGU[0], YURU_DONGU[1]));
      return k;
    });
    kaynak.then((k) => {
      this.k = new Karistirici(k, kap, yerTutucu, DONGU);
      this.mizrak = mizrakYap();
      eleTak(this.k.m, 'RightHand', this.mizrak);
      this.mizrakYeri = { ana: this.mizrak.parent!, m: this.mizrak.matrix.clone() };
      this.kapTemel = { p: this.mizrak.parent!.position.clone(), q: this.mizrak.parent!.quaternion.clone() };
      // Boru belde asılı durur; alarmda ele geçer.
      this.eldeBoru = boruYap();
      eleTak(this.k.m, 'LeftHand', this.eldeBoru, true);
      this.beldeBoru = boruYap();
      this.beldeBoru.position.set(0.17, -0.02, 0.04);
      this.beldeBoru.rotation.set(0, 0, 0.5);
      kemigeTak(this.k.m, 'Hips', this.beldeBoru);
      const bork = borkYap();
      bork.position.set(0, BORK_YER.y, BORK_YER.z);
      kemigeTak(this.k.m, 'Head', bork);
      this.hazir = true;
    }).catch(() => { /* yer tutucu kalır */ });
  }

  guncelle(dt: number, durum: GozcuDurum, t: number, o: { hiz: number; boruHazirlik: number; bitirildi: boolean; parlama: number }): void {
    const k = this.k;
    if (!k) return;
    let hedef = 'durak';
    let tek: { ad: string; zaman: number; ani?: boolean } | null = null;
    this.yuruyor = this.yuruyor ? o.hiz >= DUR_ESIK : o.hiz > YURU_ESIK;
    const yuruyor = this.yuruyor;
    switch (durum) {
      case 'devriye': hedef = yuruyor ? 'yuru' : 'durak'; break;
      // Kart 13: dururken yerinde tarar; yürürken tarayarak yürüme klibi.
      case 'supheli': hedef = yuruyor ? 'supheli' : 'tara'; break;
      case 'ariyor': hedef = yuruyor ? 'supheli' : 'ara'; break;
      case 'alarm': tek = { ad: 'boru', zaman: KALDIR[0] + (KALDIR[1] - KALDIR[0]) * Math.min(1, t / o.boruHazirlik) }; break;
      // Boru çalındıktan sonra tetikte kollar (Shouting_Angrily mızrakla iki büklüm görünüyordu, çıkarıldı).
      case 'tetik': hedef = yuruyor ? 'supheli' : 'tara'; break;
      case 'sarsildi': tek = { ad: 'sarsil', zaman: Math.min(1, t / 0.35) * Math.min(0.9, k.sure('sarsil')) }; break;
      // Boğulma klibi yavaş (9 sn): ceset kaybolmadan yere insin diye hızlandırılır.
      case 'olu': tek = o.bitirildi ? { ad: 'bogul', zaman: t * 2.5, ani: true } : { ad: 'olum', zaman: t, ani: true }; break;
    }
    const elde = durum === 'alarm';
    if (this.eldeBoru) this.eldeBoru.visible = elde;
    // Yere yatınca beldeki boru toprağa giriyordu: düşüşün sonunda gizlenir.
    if (this.beldeBoru) this.beldeBoru.visible = !elde && !(durum === 'olu' && t > 0.8);
    k.hizAyarla('yuru', THREE.MathUtils.clamp(o.hiz / DOGAL_YURU, YURU_HIZ[0], YURU_HIZ[1]));
    // Tarayarak yürüme klibi yürürken gerçek hıza bağlı (Kart 13: dururken artık yerinde tarama klibi oynar).
    k.hizAyarla('supheli', yuruyor ? THREE.MathUtils.clamp(o.hiz / DOGAL_ARA, YURU_HIZ[0], YURU_HIZ[1]) : 1);
    k.guncelle(dt, hedef, tek, o.parlama);
    this.mizrakDik(k.ortalama({ tara: 1 }));
    this.mizrakDusur(dt, durum === 'olu');
  }

  /** Kart 13 (görsel denetçi, E.7): tarama klibi baltalı; mızrağı gövdenin önünde süpürüyordu. Taramada mızrak dünyada dik
   * (uç yukarı, 5° öne), sağ elde, gövdeden 6 cm dışarıda tutulur (nöbetçi duruşu). w: tarama klibinin ağırlığı. */
  private mizrakDik(w: number): void {
    const z = this.mizrak, k = this.k, t = this.kapTemel, kap = this.mizrakYeri?.ana;
    if (!z || !k || !t || !kap || !kap.parent) return;
    kap.position.copy(t.p); // her kare elin üstündeki temel duruştan başlanır (birikmesin)
    kap.quaternion.copy(t.q);
    if (this.dusen || w < 0.01) return;
    k.m.updateMatrixWorld(true);
    const mq = k.m.getWorldQuaternion(new THREE.Quaternion());
    const on = new THREE.Vector3(0, 0, 1).applyQuaternion(mq), sag = new THREE.Vector3(-1, 0, 0).applyQuaternion(mq);
    const simdi = new THREE.Vector3(0, 1, 0).applyQuaternion(kap.getWorldQuaternion(new THREE.Quaternion()));
    const hedef = new THREE.Vector3(0, 1, 0).addScaledVector(on, Math.tan(THREE.MathUtils.degToRad(5))).normalize();
    const dq = new THREE.Quaternion().setFromUnitVectors(simdi, simdi.clone().lerp(hedef, w).normalize());
    const ebeveyn = kap.parent.getWorldQuaternion(new THREE.Quaternion());
    kap.quaternion.copy(ebeveyn.clone().invert().multiply(dq).multiply(kap.getWorldQuaternion(new THREE.Quaternion())));
    // Gövdeden dışarı: kabın dünya konumu sağa 6 cm (yerel uzaya çevrilerek).
    const dunya = kap.getWorldPosition(new THREE.Vector3()).addScaledVector(sag, 0.06 * w);
    kap.position.copy(kap.parent.worldToLocal(dunya));
  }

  /** Ölünce mızrak elden düşer ve yere yatar (elde kalınca ceset üstünde dikiliyordu). */
  private mizrakDusur(dt: number, olu: boolean): void {
    const z = this.mizrak, y = this.mizrakYeri, k = this.k;
    if (!z || !y || !k) return;
    const kap = k.m.parent;
    if (!kap) return;
    if (olu && !this.dusen) {
      k.m.updateMatrixWorld(true);
      kap.attach(z);
      // İki ölüm klibi de öne kapanıyor: mızrak cesedin sağ yanına, gövdeye paralel (ucu öne) düşer; içinden geçmez.
      this.dusen = { hiz: 0, hedef: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)), yer: new THREE.Vector3(-0.8, 0, 0.5) };
    } else if (!olu && this.dusen) {
      y.ana.add(z);
      z.matrix.copy(y.m);
      z.matrix.decompose(z.position, z.quaternion, z.scale);
      this.dusen = null;
    }
    if (this.dusen) {
      this.dusen.hiz += 9.8 * dt;
      z.position.y = Math.max(0.03, z.position.y - this.dusen.hiz * dt);
      const f = Math.min(1, dt * 5);
      z.position.x += (this.dusen.yer.x - z.position.x) * f;
      z.position.z += (this.dusen.yer.z - z.position.z) * f;
      z.quaternion.slerp(this.dusen.hedef, Math.min(1, dt * 5));
    }
  }
}
