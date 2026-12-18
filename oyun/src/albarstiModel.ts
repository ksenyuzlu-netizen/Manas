// 8.5: Albarstı (kar ruhu patron) Meshy modeli: gövde (kendi iskeleti, 2,5 m) + ayrı saç (yüzü ayıklanmış).
// Klip yok (teknik karar): bütün duruşlar kodla, kemikler model uzayında yönlendirilerek kurulur.
// Dövüş koreografı (#80 öncesi rapor): süzülür (ayak yerden bir karış), saç dalgalı; pençe uyarısı bir kol yukarı-geri,
// tırnak açık; vuruş kırbaç gibi çapraz; sersem büzülür, baş sallanır; ocaktan çekinme geri sıçrar, kol yüze siper;
// diz: kara iner. Model yönü +Z, sol el +X.
import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { ortakYukle } from './bozkirModel';

const BOY = 2.5;
const SAC_BOY = 0.69; // baş açıklığı gövdenin başına uysun (saç modelinin enine 0,32'si baş)
const SAC_UZAT = 1.4; // saç sırtın ortasına insin
const HAVA = 0.25; // süzülme yüksekliği

type V = [number, number, number];
/** Kol yönleri (model uzayı, sağ kol için; sol kolda x aynalanır). */
const KOL: Record<string, { ust: V; alt: V }> = {
  bos: { ust: [-0.3, -0.95, 0.06], alt: [-0.15, -0.9, 0.4] },
  kur: { ust: [-0.5, 0.7, -0.7], alt: [-0.15, 0.75, 0.45] }, // pençe kurulur: omuz üstünden geri (vuruş çaprazının ters ucu)
  vur: { ust: [0.7, -0.35, 0.6], alt: [0.85, -0.3, 0.4] }, // çapraz kırbaç sonu (yay ekran düzleminde, kameraya kısalmasın)
  siper: { ust: [-0.25, -0.3, 0.9], alt: [0.5, 0.8, 0.3] }, // kol yüze siper
  sar: { ust: [-0.05, -0.99, 0.1], alt: [0.05, -0.97, 0.2] }, // sersem: kollar cansız sarkık, omuz çöker
  geri: { ust: [-0.45, -0.7, -0.55], alt: [-0.3, -0.75, -0.6] }, // vuruşta öbür kol geriye denge
  diz: { ust: [-0.25, -0.95, 0.2], alt: [-0.1, -0.95, 0.3] },
  koru: { ust: [-0.3, -0.5, 0.8], alt: [-0.1, -0.2, 0.97] }, // pençe kurarken öbür kol önde
};
const BACAK: Record<string, { ust: V; alt: V; ayak: V }> = {
  hava: { ust: [-0.06, -0.98, 0.15], alt: [-0.02, -0.95, -0.3], ayak: [0, -0.85, 0.5] },
  diz: { ust: [-0.1, -0.95, 0.3], alt: [0, 0.08, -1], ayak: [0, 0.1, -1] }, // kaval yatay, ayak üstü yerde
};

export type AlbarstiDurum = 'bekliyor' | 'gizli' | 'sokul' | 'uyari' | 'sersem' | 'kiliklar' | 'gecis' | 'diz' | 'bagli';

let kaynak: Promise<[THREE.Group, THREE.Group]> | null = null;
function yukle(): Promise<[THREE.Group, THREE.Group]> {
  kaynak ??= Promise.all([ortakYukle('albarsti.glb', BOY, {}, {}), ortakYukle('albarsti_sac.glb', SAC_BOY, {}, {})]).then(([g, s]) => [g.sahne, s.sahne]);
  return kaynak;
}

const vek = (v: V, ayna: number) => new THREE.Vector3(v[0] * ayna, v[1], v[2]).normalize();

export class AlbarstiModel {
  hazir = false;
  private m: THREE.Group | null = null;
  private kemik = new Map<string, THREE.Object3D>();
  private dinlenme = new Map<THREE.Object3D, THREE.Quaternion>();
  private malzemeler: THREE.MeshStandardMaterial[] = [];
  /** Görünmezken gölge düşmez (ruhun yerini ele vermesin). */
  private golgeli: THREE.Mesh[] = [];
  private sacPivot = new THREE.Group();
  private sacKap = new THREE.Group();
  /** Yumuşatılan duruş ağırlıkları. */
  private w = { kur: 0, vur: 0, siper: 0, sar: 0, diz: 0, hava: 1 };
  private oncekiDurum: AlbarstiDurum = 'bekliyor';
  private vurusT = -1;
  private cekinT = -1;
  private sacOlcek = 1;
  private suzulY = 0;

  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    yukle().then(([govde, sac]) => {
      const m = govde;
      this.m = m;
      m.traverse((o) => {
        const s = o as THREE.Mesh;
        if (!s.isMesh) return;
        this.golgeli.push(s);
        s.frustumCulled = false;
        const mat = (s.material as THREE.MeshStandardMaterial).clone();
        mat.transparent = true;
        mat.emissive = new THREE.Color(0xffffff);
        mat.emissiveIntensity = 0;
        s.material = mat;
        this.malzemeler.push(mat);
      });
      m.traverse((o) => { if ((o as THREE.Bone).isBone) { this.kemik.set(o.name, o); this.dinlenme.set(o, o.quaternion.clone()); } });
      kap.add(m);
      m.updateMatrixWorld(true);
      this.saciTak(sac);
      for (const o of yerTutucu) o.visible = false;
      this.hazir = true;
    }).catch(() => { /* yer tutucu kalır */ });
  }

  /** Saç başın tepesine oturur (yüz boşluğu öne); tepeden sallanan bir kaba konur. */
  private saciTak(sac: THREE.Group): void {
    const bas = this.kemik.get('Head'), tepe = this.kemik.get('HeadTop_End');
    if (!bas || !tepe || !this.m) return;
    sac.traverse((o) => {
      const s = o as THREE.Mesh;
      if (!s.isMesh) return;
      this.golgeli.push(s);
      const mat = (s.material as THREE.MeshStandardMaterial).clone();
      mat.transparent = true;
      mat.side = THREE.DoubleSide;
      mat.color.setRGB(0.95, 1.12, 0.85); // bakırdan sarıya (konsept: sarı saç)
      mat.emissive = new THREE.Color(0xffffff);
      mat.emissiveIntensity = 0;
      s.material = mat;
      this.malzemeler.push(mat);
    });
    // Kök = saçın tepe bölgesinin (üst %6) ortası; saç tek yana savruk olduğu için kutu ortası başı kaydırır.
    sac.updateMatrixWorld(true);
    const kutu = new THREE.Box3().setFromObject(sac);
    const esik = kutu.max.y - (kutu.max.y - kutu.min.y) * 0.06;
    const tepeOrta = new THREE.Vector3();
    let n = 0;
    const v = new THREE.Vector3();
    sac.traverse((o) => {
      const s = o as THREE.Mesh;
      if (!s.isMesh) return;
      const pos = s.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(s.matrixWorld);
        if (v.y > esik) { tepeOrta.add(v); n++; }
      }
    });
    if (n) tepeOrta.divideScalar(n);
    sac.position.set(-tepeOrta.x + sac.position.x, -kutu.max.y + sac.position.y, -tepeOrta.z + sac.position.z);
    this.sacKap.add(sac);
    this.sacKap.scale.y = SAC_UZAT;
    this.sacPivot.add(this.sacKap);
    const tepeW = tepe.getWorldPosition(new THREE.Vector3());
    const basW = bas.getWorldPosition(new THREE.Vector3());
    const kokW = new THREE.Vector3(basW.x, tepeW.y + 0.05, basW.z - 0.03);
    this.m.parent?.add(this.sacPivot);
    this.sacPivot.position.copy(this.m.parent ? this.m.parent.worldToLocal(kokW.clone()) : kokW);
    bas.attach(this.sacPivot);
  }

  /** Ocaktan çekinme (geri sıçrar, kol yüze siper). */
  cekin(): void { if (this.cekinT < 0) this.cekinT = 0; }
  /** Saç kesildi: kısalır. */
  sacKes(kesik: boolean): void { this.sacOlcek = kesik ? 0.35 : 1; }

  guncelle(dt: number, durum: AlbarstiDurum, t: number, o: { uyari: number; opaklik: number; parlama: number; parlamaRenk: number }): void {
    const m = this.m;
    if (!m) return;
    const sn = oyunSaati() / 1000;
    for (const [b, q] of this.dinlenme) b.quaternion.copy(q);
    // Pençe vuruşu: oyun uyarının sonunda çözer ve durumu değiştirir; kırbaç sonraki durumun üstünde oynar.
    if (this.oncekiDurum === 'uyari' && durum !== 'uyari') this.vurusT = 0;
    this.oncekiDurum = durum;
    if (this.vurusT >= 0) { this.vurusT += dt; if (this.vurusT > 0.45) this.vurusT = -1; }
    if (this.cekinT >= 0) { this.cekinT += dt; if (this.cekinT > 0.7) this.cekinT = -1; }

    const h = { kur: 0, vur: 0, siper: 0, sar: 0, diz: 0, hava: 1 };
    if (durum === 'uyari') h.kur = Math.min(1, t / Math.max(0.1, o.uyari));
    // Vuruş: 0-0,06 sn tepeye, 0,2'ye dek tut, 0,45'e dek sön (dövüş koreografı).
    if (this.vurusT >= 0) h.vur = this.vurusT < 0.06 ? this.vurusT / 0.06 : this.vurusT < 0.2 ? 1 : Math.max(0, 1 - (this.vurusT - 0.2) / 0.25);
    if (this.cekinT >= 0) h.siper = this.cekinT < 0.5 ? 1 : 0;
    if (durum === 'sersem') { h.sar = 1; h.hava = 0.15; } // sersem: süzülmesi düşer, yere yaklaşır
    if (durum === 'diz' || durum === 'bagli') { h.diz = 1; h.hava = 0; }
    // Kur ve vuruş hızlı; geri kalanı yumuşak.
    const ys = (a: number, hedef: number, hiz: number) => a + (hedef - a) * Math.min(1, hiz * dt);
    this.w.kur = h.kur > this.w.kur ? h.kur : ys(this.w.kur, h.kur, this.vurusT >= 0 ? 40 : 12); // vuruşta ~0,05 sn'de söner
    this.w.vur = h.vur;
    this.w.siper = ys(this.w.siper, h.siper, 14);
    this.w.sar = ys(this.w.sar, h.sar, 6);
    this.w.diz = ys(this.w.diz, h.diz, 3);
    this.w.hava = ys(this.w.hava, h.hava, 3);
    const w = this.w;

    // Omurga: öne eğik süzülme; kurarken sağ omuz geri döner, vuruşta öne; büzülme ve diz öne kapanır.
    const egik = 0.12 + 0.55 * w.sar + 0.3 * w.diz + 0.1 * w.vur - 0.1 * w.siper;
    const donus = -0.35 * w.kur + 0.6 * w.vur + 0.3 * w.sar * Math.sin(sn * 3.1); // sersemde gövde sendeler
    for (const ad of ['Spine', 'Spine1', 'Spine2']) {
      this.dondur(ad, [1, 0, 0], egik / 3);
      this.dondur(ad, [0, 1, 0], donus / 3);
    }
    this.dondur('Spine2', [0, 0, 1], -0.15 * w.siper + 0.3 * w.sar * Math.sin(sn * 2.3)); // geri sıçrarken yana; sersemde yalpalar
    // Baş: büzülmede sallanır, bağlıyken eğik.
    const basSal = 0.3 * w.sar * Math.sin(sn * 14);
    this.dondur('Head', [0, 1, 0], basSal);
    this.dondur('Head', [0, 0, 1], 0.35 * w.sar); // baş yana düşer
    this.dondur('Head', [1, 0, 0], 0.1 + (durum === 'bagli' ? 0.6 : 0.25) * w.diz - 0.15 * w.siper);

    // Kollar: ağırlıklı yön karışımı.
    for (const [taraf, ayna] of [['Right', 1], ['Left', -1]] as const) {
      const sag = taraf === 'Right';
      const parca = (k: 'ust' | 'alt') => {
        const v = vek(KOL.bos[k], ayna).multiplyScalar(1);
        const karis = (ad: string, a: number) => { if (a > 0.001) v.lerp(vek(KOL[ad][k], ayna), a); };
        if (sag) { karis('kur', w.kur); karis('vur', w.vur); } else { karis('koru', w.kur); karis('geri', w.vur); }
        karis('sar', w.sar);
        karis('diz', w.diz);
        karis('siper', w.siper);
        return v.normalize();
      };
      // Süzülürken hafif salınım.
      const sal = 0.06 * Math.sin(sn * 1.7 + (sag ? 0 : 1.3)) * Math.max(0, 1 - w.kur - w.vur) + 0.12 * w.sar * Math.sin(sn * 9 + (sag ? 0 : 2)); // sersemde titrek
      this.yonelt(`${taraf}Arm`, `${taraf}ForeArm`, parca('ust').add(new THREE.Vector3(0, 0, sal)).normalize());
      this.yonelt(`${taraf}ForeArm`, `${taraf}Hand`, parca('alt'));
    }
    // Bacaklar: havada sarkık, dizde kara çökük.
    for (const [taraf, ayna] of [['Right', 1], ['Left', -1]] as const) {
      const b = (k: 'ust' | 'alt' | 'ayak') => vek(BACAK.hava[k], ayna).lerp(vek(BACAK.diz[k], ayna), w.diz).normalize();
      this.yonelt(`${taraf}UpLeg`, `${taraf}Leg`, b('ust'));
      this.yonelt(`${taraf}Leg`, `${taraf}Foot`, b('alt'));
      this.yonelt(`${taraf}Foot`, `${taraf}ToeBase`, b('ayak'));
    }

    // Yere oturt: en alçak nokta (ayak ucu, diz) yerde; süzülürken bir karış yukarıda, hafif dalgalanır.
    m.position.y = 0;
    m.position.z = this.cekinT >= 0 ? -0.6 * Math.sin(Math.min(1, this.cekinT / 0.35) * Math.PI / 2) : 0;
    m.updateMatrixWorld(true);
    let enAlt = Infinity;
    for (const ad of ['LeftToe_End', 'RightToe_End', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot']) {
      const b = this.kemik.get(ad);
      if (b) enAlt = Math.min(enAlt, m.worldToLocal(b.getWorldPosition(new THREE.Vector3())).y * m.scale.y);
    }
    if (!isFinite(enAlt)) enAlt = 0;
    const hedefY = -enAlt + 0.11 * w.diz + w.hava * (HAVA + 0.06 * Math.sin(sn * 1.3)) + (this.cekinT >= 0 && this.cekinT < 0.35 ? 0.25 * Math.sin(this.cekinT / 0.35 * Math.PI) : 0);
    this.suzulY = this.suzulY === 0 ? hedefY : this.suzulY + (hedefY - this.suzulY) * Math.min(1, 10 * dt);
    m.position.y = this.suzulY;

    // Saç: tipi gibi dalgalanır (vuruşta savrulur); kesilince kısalır.
    this.sacPivot.rotation.set(0.25 + 0.12 * Math.sin(sn * 2.1) - 0.3 * w.vur, 0, 0.18 * Math.sin(sn * 1.4) + 0.2 * w.kur - 0.35 * w.vur);
    this.sacKap.scale.y += (SAC_UZAT * this.sacOlcek - this.sacKap.scale.y) * Math.min(1, 6 * dt);

    for (const g of this.golgeli) g.castShadow = o.opaklik > 0.4;
    for (const mat of this.malzemeler) {
      mat.opacity = o.opaklik;
      mat.depthWrite = o.opaklik > 0.6;
      mat.emissive.setHex(o.parlamaRenk);
      mat.emissiveIntensity = o.parlama;
    }
  }

  /** Kemiği, çocuğuna giden yönü model uzayındaki hedefe çevirecek kadar döndürür. */
  private yonelt(ad: string, cocukAd: string, hedef: THREE.Vector3): void {
    const b = this.kemik.get(ad), c = this.kemik.get(cocukAd), m = this.m;
    if (!b || !c || !m) return;
    b.updateMatrixWorld(true);
    const bw = b.getWorldPosition(new THREE.Vector3()), cw = c.getWorldPosition(new THREE.Vector3());
    const simdi = cw.sub(bw).normalize();
    const hw = hedef.clone().applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const dq = new THREE.Quaternion().setFromUnitVectors(simdi, hw);
    const kq = b.getWorldQuaternion(new THREE.Quaternion());
    const ebeveyn = b.parent ? b.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    b.quaternion.copy(ebeveyn.invert().multiply(dq).multiply(kq));
    b.updateMatrixWorld(true);
  }

  /** Kemiği model uzayındaki bir eksen çevresinde döndürür. */
  private dondur(ad: string, eksen: V, aci: number): void {
    const b = this.kemik.get(ad), m = this.m;
    if (!b || !m || Math.abs(aci) < 1e-5) return;
    b.updateMatrixWorld(true);
    const ew = new THREE.Vector3(...eksen).applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion()));
    const yerel = ew.applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(yerel, aci));
    b.updateMatrixWorld(true);
  }
}
