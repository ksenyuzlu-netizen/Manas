// 8.4: okçu (karar #72): yağmacı gövdesi, koyu zeytin kaftan, kısa bozkır yayı sol elde, sadak sırtta.
// Hareketleri kendine ait (Kural E.6). Atış döngüsü: sırttan ok al → nişan → (beyaz uyarı) ger → bırak.
import * as THREE from 'three';
import { ortakYukle, eleTak, kemigeTak, Karistirici, type Kaynak } from './bozkirModel';

const KLIP = {
  bos: 'Idle_4', fark: 'Archery_Aim_with_Lateral_Scan', ileri: 'Walk_Forward_with_Bow_Aimed', geri: 'Walk_Backward_with_Bow_Aimed',
  nisan: 'Archery_Shot_2', atis: 'Draw_and_Shoot_from_Back', sarsil: 'Hit_Reaction_with_Bow', sendele: 'Stumble_Walk', olum: 'Shot_and_Fall_Backward',
};
const DONGU = ['bos', 'fark', 'ileri', 'geri', 'nisan', 'sendele'];
/** Draw_and_Shoot_from_Back bölümleri (sn): sırttan ok alma, yayı kaldırıp germe. */
const AL = [0.3, 3.65], GER = [3.65, 5.4];
const AL_HIZ = 1.6;
/** Klipte yay kolunun baktığı yön (derece, ön = 0; ölçüm: sağ elden sol ele). Gövde ters yöne döndürülür ki ok öne gitsin. */
const NISAN_ACI: Record<string, number> = { fark: 96, nisan: 95, atis: 53, ileri: 9, geri: 9, sarsil: 0 };
const DOGAL_YURU = 1.1; // m/sn (yürüme kliplerinin doğal hızı, yaklaşık)

const AGAC = new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.8 });
const BOYNUZ = new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: 0.6 });
const KIRIS = new THREE.MeshBasicMaterial({ color: 0xd8cfb8 });
const DERI = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.9 });
const TELEK = new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.9 });

interface Yay { g: THREE.Group; ic: THREE.Group; kiris: [THREE.Mesh, THREE.Mesh]; uc: [THREE.Vector3, THREE.Vector3]; ok: THREE.Mesh }

/** İki nokta arasına birim boylu silindiri yerleştirir. */
function cizgi(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3): void {
  const d = new THREE.Vector3().subVectors(b, a);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(1, Math.max(0.001, d.length()), 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

/** Kısa kompozit bozkır yayı: kabzadan iki kol, uçlar geri kıvrık (siyah); kiriş iki parça (gerilince ele uzanır).
 *  +Y boyunca, karın +Z (hedefe doğru). */
export function yayYap(): Yay {
  const g = new THREE.Group();
  const ic = new THREE.Group();
  const noktalar: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16 * 2 - 1; // -1..1
    const z = 0.09 * (1 - u * u) - 0.07 * Math.max(0, Math.abs(u) - 0.75) / 0.25;
    noktalar.push(new THREE.Vector3(0, u * 0.55, z));
  }
  ic.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), 32, 0.014, 6), AGAC));
  const kabza = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), BOYNUZ);
  kabza.position.z = 0.09;
  ic.add(kabza);
  const tel = new THREE.CylinderGeometry(0.003, 0.003, 1, 4);
  const kiris: [THREE.Mesh, THREE.Mesh] = [new THREE.Mesh(tel, KIRIS), new THREE.Mesh(tel, KIRIS)];
  ic.add(kiris[0], kiris[1]);
  ic.position.z = -0.09; // kabza yumrukta
  g.add(ic);
  const uc: [THREE.Vector3, THREE.Vector3] = [noktalar[0].clone(), noktalar[16].clone()];
  const orta = uc[0].clone().add(uc[1]).multiplyScalar(0.5);
  cizgi(kiris[0], uc[0], orta);
  cizgi(kiris[1], orta, uc[1]);
  const ok = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), AGAC);
  ok.visible = false;
  ic.add(ok);
  return { g, ic, kiris, uc, ok };
}

/** Sırt sadağı: deri kılıf, ağzından üç ok telek. +Y yukarı. */
function sadakYap(): THREE.Group {
  const g = new THREE.Group();
  const kilif = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.55, 10), DERI);
  g.add(kilif);
  for (let i = 0; i < 3; i++) {
    const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), AGAC);
    sap.position.set((i - 1) * 0.025, 0.35, (i % 2) * 0.015);
    g.add(sap);
    const tel = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.08, 0.03), TELEK);
    tel.position.set((i - 1) * 0.025, 0.41, (i % 2) * 0.015);
    g.add(tel);
  }
  return g;
}

let kaynak: Promise<Kaynak> | null = null;

export type OkcuDurum = 'bos' | 'farkEtti' | 'konum' | 'ger' | 'nisan' | 'doldur' | 'sarsildi' | 'sendele' | 'olu';

export class OkcuModel {
  hazir = false;
  private k: Karistirici | null = null;
  private oncekiDurum: OkcuDurum = 'bos';
  private alT = 99; // sn: atıştan sonra sırttan yeni ok alma
  private yay: Yay | null = null;
  private sagEl: THREE.Object3D | null = null;

  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    kaynak ??= ortakYukle('okcu.glb', 1.75, KLIP, { sag: true, sol: true });
    kaynak.then((k) => {
      this.k = new Karistirici(k, kap, yerTutucu, DONGU);
      this.yay = yayYap();
      eleTak(this.k.m, 'LeftHand', this.yay.g, true);
      this.sagEl = this.k.m.getObjectByName('RightHand') ?? null;
      const sadak = sadakYap();
      sadak.position.set(0.12, 0.05, -0.17);
      sadak.rotation.z = -0.45;
      kemigeTak(this.k.m, 'Spine02', sadak);
      this.hazir = true;
    }).catch(() => { /* yer tutucu kalır */ });
  }

  /** hiz: yerdeki hız (m/sn), geri: bakışın tersine yürüyor. */
  guncelle(dt: number, durum: OkcuDurum, t: number, o: { uyariSure: number; sarsilSure: number; hiz: number; geri: boolean; parlama: number }): void {
    const k = this.k;
    if (!k) return;
    if (this.oncekiDurum === 'ger' && durum !== 'ger') this.alT = 0;
    this.oncekiDurum = durum;
    this.alT += dt;
    let hedef = 'bos';
    let tek: { ad: string; zaman: number; ani?: boolean } | null = null;
    const yuruyor = o.hiz > 0.3;
    switch (durum) {
      case 'bos': hedef = 'bos'; break;
      case 'farkEtti': hedef = 'fark'; break;
      case 'konum': case 'nisan': case 'doldur': {
        const alZaman = AL[0] + this.alT * AL_HIZ;
        if (!yuruyor && alZaman < AL[1]) tek = { ad: 'atis', zaman: alZaman };
        else hedef = yuruyor ? (o.geri ? 'geri' : 'ileri') : 'nisan';
        break;
      }
      case 'ger': tek = { ad: 'atis', zaman: GER[0] + (GER[1] - GER[0]) * Math.min(1, t / o.uyariSure) }; break;
      case 'sarsildi': tek = { ad: 'sarsil', zaman: Math.min(1, t / o.sarsilSure) * Math.min(1, k.sure('sarsil')) }; break;
      case 'sendele': hedef = 'sendele'; break;
      case 'olu': tek = { ad: 'olum', zaman: t, ani: true }; break;
    }
    const yh = THREE.MathUtils.clamp(o.hiz / DOGAL_YURU, 0.6, 2.2);
    k.hizAyarla('ileri', yh);
    k.hizAyarla('geri', yh);
    k.guncelle(dt, hedef, tek, o.parlama);
    k.m.rotation.y = -THREE.MathUtils.degToRad(k.ortalama(NISAN_ACI));
    this.kirisGer(durum === 'ger' ? Math.min(1, t / o.uyariSure) : 0);
  }

  /** Gerilirken kirişin ortası sağ ele gider (p: germe oranı). */
  private kirisGer(p: number): void {
    const y = this.yay;
    if (!y || !this.k) return;
    const orta = y.uc[0].clone().add(y.uc[1]).multiplyScalar(0.5);
    let cekili = false;
    if (p > 0.25 && this.sagEl) {
      this.k.m.updateMatrixWorld(true);
      const el = this.sagEl.getWorldPosition(new THREE.Vector3());
      y.ic.worldToLocal(el);
      if (el.distanceTo(orta) < 1.1) { orta.copy(el); cekili = true; }
    }
    cizgi(y.kiris[0], y.uc[0], orta);
    cizgi(y.kiris[1], orta, y.uc[1]);
    // Kirişe takılı ok: gezden kabzanın biraz önüne.
    y.ok.visible = cekili;
    if (cekili) cizgi(y.ok, orta, new THREE.Vector3(0, 0, 0.2));
  }
}
