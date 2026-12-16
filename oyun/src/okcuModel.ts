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
/** Kart 12: ayak izinden ölçülen doğal hızlar (m/sn); oynatma 0,6–2,2×. */
const DOGAL_ILERI = 1.04, DOGAL_GERI = 0.88;

const AGAC = new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.8 });
const BOYNUZ = new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: 0.6 });
const KIRIS = new THREE.MeshBasicMaterial({ color: 0xd8cfb8 });
const DERI = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.9 });
const OK_DEMIR = new THREE.MeshStandardMaterial({ color: 0x777b80, metalness: 0.7, roughness: 0.4 });
const TELEK = new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.9 });

interface Yay { g: THREE.Group; ic: THREE.Group; govde: THREE.Mesh; evre: { geo: THREE.TubeGeometry; uc: [THREE.Vector3, THREE.Vector3]; kopru: [THREE.Vector3, THREE.Vector3] }[]; uc: [THREE.Vector3, THREE.Vector3]; kiris: THREE.Mesh[]; ok: THREE.Group }

/** İki nokta arasına birim boylu silindiri yerleştirir. */
function cizgi(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3): void {
  const d = new THREE.Vector3().subVectors(b, a);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(1, Math.max(0.001, d.length()), 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

/** Kısa kompozit bozkır yayı: kabzadan okçuya kavisli iki kol, sert uçlar (siyah) öne kıvrık; kiriş iki parça (gerilince ele uzanır).
 *  +Y boyunca, karın +Z (hedefe doğru). Gerilirken kollar bükülür (#73 denetimi: tam germede uçlar kabzanın ~%23 açıklık gerisinde). */
const N_YAY = 24, DIZ = 0.72, EVRE = 6, OK_YAN = 0.035, OK_UST = 0.03, KOPRU = 0.012;
/** Dizdeki kiriş köprüsü: kurulu yayda kiriş buraya dayanır, siyah kirişin önünde kalır (#73 denetimi). */
function kopruNoktalari(p: number): [THREE.Vector3, THREE.Vector3] {
  const diz = 0.06 - 0.16 * p, boy = 0.55 * (1 - 0.09 * p);
  return [new THREE.Vector3(0, -DIZ * boy, diz - KOPRU), new THREE.Vector3(0, DIZ * boy, diz - KOPRU)];
}
function yayNoktalari(p: number): THREE.Vector3[] {
  const n: THREE.Vector3[] = [];
  const diz = 0.06 - 0.16 * p; // diz noktası gerildikçe okçuya doğru geri gelir
  const boy = 0.55 * (1 - 0.09 * p);
  for (let i = 0; i <= N_YAY; i++) {
    const u = i / N_YAY * 2 - 1; // -1..1
    const a = Math.abs(u);
    const z = a <= DIZ ? 0.2 - (0.2 - diz) * (a / DIZ) ** 2 : diz + 0.045 * (a - DIZ) / (1 - DIZ);
    n.push(new THREE.Vector3(0, u * boy, z));
  }
  return n;
}
export function yayYap(): Yay {
  const g = new THREE.Group();
  const ic = new THREE.Group();
  // Kurulu bozkır yayı yandan: kabza en önde (hedef +Z), kollar okçuya doğru kavislenir,
  // dizden sonra düz sert uçlar (siyah) yeniden öne kıvrılır. Kiriş uçlara bağlı; kabzaya ~10 cm.
  const evre: Yay['evre'] = [];
  for (let e = 0; e < EVRE; e++) {
    const n = yayNoktalari(e / (EVRE - 1));
    evre.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(n), 32, 0.014, 6), uc: [n[0], n[N_YAY]], kopru: kopruNoktalari(e / (EVRE - 1)) });
  }
  const govde = new THREE.Mesh(evre[0].geo, AGAC);
  ic.add(govde);
  const kabza = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), BOYNUZ);
  kabza.position.z = 0.2;
  ic.add(kabza);
  const tel = new THREE.CylinderGeometry(0.003, 0.003, 1, 4);
  const kiris = [0, 1, 2, 3].map(() => new THREE.Mesh(tel, KIRIS));
  ic.add(...kiris);
  ic.position.z = -0.2; // kabza yumrukta
  g.add(ic);
  const uc: [THREE.Vector3, THREE.Vector3] = [evre[0].uc[0].clone(), evre[0].uc[1].clone()];
  // Kirişteki ok: gez kirişte, demir uç yayın önünde, telekler kirişe yakın (yönü uzaktan okunsun).
  const ok = new THREE.Group();
  const okGovde = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), AGAC);
  okGovde.name = 'govde';
  const temren = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.07, 6), OK_DEMIR);
  temren.name = 'uc';
  ok.add(okGovde, temren);
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.09, 0.028), TELEK);
    t.position.set(0, 0.07, 0);
    t.rotation.y = (i * Math.PI * 2) / 3;
    t.translateZ(0.016);
    ok.add(t);
  }
  ok.visible = false;
  ic.add(ok);
  return { g, ic, govde, evre, uc, kiris, ok };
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
  private yuruyor = false;
  private oncekiDurum: OkcuDurum = 'bos';
  private alT = 99; // sn: atıştan sonra sırttan yeni ok alma
  private yay: Yay | null = null;
  private sagEl: THREE.Object3D | null = null;
  private solEl: THREE.Object3D | null = null;
  private yayAci = 0; // yayın kendi ekseni çevresinde dönüşü (rad)

  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    kaynak ??= ortakYukle('okcu.glb', 1.75, KLIP, { sag: true, sol: true });
    kaynak.then((k) => {
      this.k = new Karistirici(k, kap, yerTutucu, DONGU);
      this.yay = yayYap();
      eleTak(this.k.m, 'LeftHand', this.yay.g, true);
      this.sagEl = this.k.m.getObjectByName('RightHand') ?? null;
      this.solEl = this.k.m.getObjectByName('LeftHand') ?? null;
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
    this.yuruyor = this.yuruyor ? o.hiz >= 0.25 : o.hiz > 0.35; // Kart 12: histerezis (rig-animasyon)
    const yuruyor = this.yuruyor;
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
    k.hizAyarla('ileri', THREE.MathUtils.clamp(o.hiz / DOGAL_ILERI, 0.6, 2.2));
    k.hizAyarla('geri', THREE.MathUtils.clamp(o.hiz / DOGAL_GERI, 0.6, 2.2));
    k.guncelle(dt, hedef, tek, o.parlama);
    k.m.rotation.y = -THREE.MathUtils.degToRad(k.ortalama(NISAN_ACI));
    this.yayiCevir(dt, durum === 'nisan' || durum === 'ger' || durum === 'konum' || durum === 'farkEtti' || durum === 'doldur');
    this.kirisGer(durum === 'ger' ? Math.min(1, t / o.uyariSure) : 0);
  }

  /** Klipteki bilek açısı yayı yana çeviriyordu (sırtı ~75° yana bakıyordu). Yay kendi ekseni çevresinde döndürülür:
   *  nişanda sırtı sağ elden sol ele (okun gideceği yöne), öbür durumlarda gövdenin önüne bakar. */
  private yayiCevir(dt: number, nisanda: boolean): void {
    const y = this.yay, k = this.k;
    if (!y || !k || !this.sagEl || !this.solEl) return;
    y.g.rotation.y = 0;
    k.m.updateMatrixWorld(true);
    const L = this.solEl.getWorldPosition(new THREE.Vector3()), R = this.sagEl.getWorldPosition(new THREE.Vector3());
    const d = L.clone().sub(R);
    if (!nisanda || d.length() < 0.35) d.set(0, 0, 1).transformDirection(k.m.parent!.matrixWorld);
    const e = y.g.matrixWorld.elements;
    const xW = new THREE.Vector3(e[0], e[1], e[2]).normalize(), yW = new THREE.Vector3(e[4], e[5], e[6]).normalize(), zW = new THREE.Vector3(e[8], e[9], e[10]).normalize();
    d.addScaledVector(yW, -d.dot(yW));
    if (d.lengthSq() < 1e-6) return;
    const hedef = Math.atan2(d.dot(xW), d.dot(zW));
    let fark = hedef - this.yayAci;
    fark = Math.atan2(Math.sin(fark), Math.cos(fark));
    this.yayAci += fark * (1 - Math.exp(-15 * dt));
    y.g.rotation.y = this.yayAci;
    y.g.updateMatrixWorld(true);
  }

  /** Gerilirken kirişin ortası sağ ele gider (p: germe oranı). */
  private kirisGer(p: number): void {
    const y = this.yay;
    if (!y || !this.k) return;
    // Çekili mi: sağ el kirişin ortasına yetişiyor mu? Yetişmiyorsa yay kurulu (bükülmesiz) kalır.
    let el: THREE.Vector3 | null = null;
    if (p > 0.25 && this.sagEl) {
      this.k.m.updateMatrixWorld(true);
      el = this.sagEl.getWorldPosition(new THREE.Vector3());
      y.ic.worldToLocal(el);
      const kur = y.evre[0];
      if (el.distanceTo(kur.uc[0].clone().add(kur.uc[1]).multiplyScalar(0.5)) >= 1.1) el = null;
    }
    const cekili = el !== null;
    // Kollar germe oranına göre bükülür (önceden kurulmuş evrelerden).
    const ev = y.evre[cekili ? Math.round(Math.min(1, p) * (EVRE - 1)) : 0];
    if (y.govde.geometry !== ev.geo) y.govde.geometry = ev.geo;
    y.uc[0].copy(ev.uc[0]); y.uc[1].copy(ev.uc[1]);
    let orta: THREE.Vector3;
    const gecis = THREE.MathUtils.smoothstep(p, 0.25, 0.4); // kiriş köprüden ele yumuşak geçer
    if (el && gecis < 1) {
      // Geçiş: kiriş henüz köprülerde, ortası ele doğru kayar.
      const [a, b] = ev.kopru;
      orta = a.clone().add(b).multiplyScalar(0.5).lerp(el, gecis);
      cizgi(y.kiris[0], y.uc[0], a);
      cizgi(y.kiris[1], a, orta);
      cizgi(y.kiris[2], orta, b);
      cizgi(y.kiris[3], b, y.uc[1]);
      y.kiris[2].visible = y.kiris[3].visible = true;
    } else if (el) {
      // Çekili: kiriş uçlardan ele (dizler kirişin önünde kalır).
      orta = el;
      cizgi(y.kiris[0], y.uc[0], orta);
      cizgi(y.kiris[1], orta, y.uc[1]);
      y.kiris[2].visible = y.kiris[3].visible = false;
    } else {
      // Kurulu: uç → alt köprü → üst köprü → uç.
      const [a, b] = ev.kopru;
      orta = a.clone().add(b).multiplyScalar(0.5);
      cizgi(y.kiris[0], y.uc[0], a);
      cizgi(y.kiris[1], a, orta);
      cizgi(y.kiris[2], orta, b);
      cizgi(y.kiris[3], b, y.uc[1]);
      y.kiris[2].visible = y.kiris[3].visible = true;
    }
    // Kirişe takılı ok: gezden kabzanın biraz önüne.
    y.ok.visible = cekili;
    if (cekili) {
      const on = new THREE.Vector3(OK_YAN, OK_UST, 0.32);
      const d = new THREE.Vector3().subVectors(on, orta);
      const L = d.length();
      orta.x += OK_YAN; orta.y += OK_UST; // ok kabzanın yanından geçer (başparmakla çekiş; doğrulanmadı)
      y.ok.position.copy(orta);
      y.ok.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      const g = y.ok.getObjectByName('govde')!, u = y.ok.getObjectByName('uc')!;
      g.scale.set(1, L, 1);
      g.position.y = L / 2;
      u.position.y = L + 0.035;
    }
  }
}
