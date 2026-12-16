// 8.5: Malgun modeli (kostüm tasarımı 8.5: kaba plaka, siperli miğfer, tek göz; Meshy 3B, kendi iskeleti).
// Hareketleri kendine ait (Kural E.6): ağır yürüyüş, baş eğik hücum, iki elle tepeden yere vurma.
// Gürz kodla (#70, demir bantlı kütük); iki el sapı tutar (IK). Süpürme, bekleme, diz çökme ve düşüş kodla.
// Dövüş koreografı: bekleme gürz iki elle yerde; yürüyüş gürz omuzda; süpürme kalça→omuz→kol yatay yay;
// yere vurma iki elle başın üstünden, gürz gömülür; savuşturulunca gürz yana düşer, dev diz çöker.
import * as THREE from 'three';
import { ortakYukle, Karistirici, ikiKemikIK, kemigeTak, type Kaynak } from './bozkirModel';
import { yumrukYap } from './manasModel';

const KLIP = {
  yuru: 'Slow_Orc_Walk_inplace',
  hucum: 'Male_Head_Down_Charge',
  vur: 'Heavy_Hammer_Swing',
};
const DONGU = ['yuru', 'hucum'];
const BOY = 4.3;
/** Kemik uzayı birimi: yağmacı eli ~21 birim, Malgun'unki ~0,7 (yumruk sabitleri bu ölçekle okunur). */
const EL_OLCEK = 0.033;
const ELK = 6; // yumruk bilekten ~0,4 m önde ve kolla döner: yakınsama için 6 tur
const EL = { eklem: 10.8, basUst: 12.5, basY: 6, parmakZ: -0.8, olcek: EL_OLCEK };
const DUR_KARE = 0; // ağır yürüyüşün ilk karesi: dizler bükük, gövde öne eğik (bekleme duruşu)
const VUR_KALK = [0.35, 1.15]; // yere vurma: gürzü başın üstüne kaldırış
const VUR_IN = [1.15, 1.65]; // iniş ve yere çarpma
const VUR_SON = 1.83; // eğik kalış (diz çökme duruşu da bu)
const DOGAL_YURU = 1.04; // Kart 12: ayak izinden ölçüldü (eski 1,3)
const DIZ_IN = 0.9; // diz çökünce kalça bu kadar iner (m): uyluk boyu kadar yerde kalır
const DOGAL_HUCUM = 11.56; // klibin ayak hızı (m/sn, 4,3 m boyda; Kart 12 ölçümü, eski 12,8)

const AGAC = new THREE.MeshStandardMaterial({ color: 0x5a3e24, roughness: 0.9 });
const KUTUK = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.95 });
const DEMIR = new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 0.3, roughness: 0.55 });

/** Gürz (2,45 m): sağ el kavraması 0'da, baş +Y'de; sol el sapın dibine yakın. */
const G = { dip: -0.42, sapUc: 0.9, basUc: 1.9, sol: -0.3 };
function gurzYap(): THREE.Group {
  const g = new THREE.Group();
  const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = true;
    g.add(m);
  };
  parca(new THREE.CylinderGeometry(0.06, 0.07, G.sapUc - G.dip, 8), AGAC, (G.sapUc + G.dip) / 2);
  parca(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 8), DEMIR, G.dip + 0.03); // dip halkası
  // Kütük baş: uca doğru kalınlaşır; üç demir bant ve demir başlık.
  const boy = G.basUc - G.sapUc;
  parca(new THREE.CylinderGeometry(0.25, 0.19, boy, 10), KUTUK, G.sapUc + boy / 2);
  for (const f of [0.12, 0.5, 0.88]) {
    const r = 0.19 + 0.06 * f + 0.018;
    parca(new THREE.CylinderGeometry(r, r, 0.07, 10), DEMIR, G.sapUc + boy * f);
  }
  parca(new THREE.CylinderGeometry(0.2, 0.26, 0.05, 10), DEMIR, G.basUc + 0.02);
  return g;
}

let kaynak: Promise<Kaynak> | null = null;
function yukle(): Promise<Kaynak> {
  kaynak ??= ortakYukle('malgun.glb', BOY, KLIP, {}).then((k) => {
    // Yumruklar bir kez (geometri kopyalarla paylaşılır).
    // İkinci yere vurma için klibin ikinci kopyası: eğik duruştan kalkışa ağırlıkla geçilir (ters oynatma yok).
    const vur = k.klipler.get('vur');
    if (vur) k.klipler.set('vur2', vur.clone());
    const sag = k.sahne.getObjectByName('RightHand'), sol = k.sahne.getObjectByName('LeftHand');
    if (sag) yumrukYap(k.sahne, sag, EL);
    if (sol) yumrukYap(k.sahne, sol, { ...EL, ayna: true });
    return k;
  });
  return kaynak;
}

export type MalgunDurum = 'uyuyor' | 'gecis' | 'yaklas' | 'bekle' | 'uyari' | 'saldir' | 'saplandi' | 'gozAcik'
  | 'dinle' | 'hucumUyari' | 'hucum' | 'tokezle' | 'diz' | 'olu';
type Tutus = 'yer' | 'omuz' | 'klip' | 'savur' | 'tek' | 'birak';

export class MalgunModel {
  hazir = false;
  private k: Karistirici | null = null;
  private gurz = gurzYap();
  private solKavrama = new THREE.Object3D();
  private sagKavrama = new THREE.Object3D();
  private solKol: THREE.Object3D[] = [];
  private sagKol: THREE.Object3D[] = [];
  private omurga: THREE.Object3D[] = [];
  private gogus: THREE.Object3D | null = null;
  private kalca: THREE.Object3D | null = null;
  private bas: THREE.Object3D | null = null;
  private omuz: THREE.Object3D | null = null;
  private kolBoy = 1.3;
  private wSol = 0;
  private wSag = 0;
  private yon = new THREE.Vector3(0, -0.8, 0.6).normalize();
  private yer = new THREE.Vector3();
  private ilk = true;
  private tabanY = 0;
  private agirlik = 0;
  private dizW = 0;
  private sagBacak: THREE.Object3D[] = [];
  private solBacak: THREE.Object3D[] = [];
  /** Kodla değiştirilen kemiklerin klip değerleri (her kare geri yüklenir). */
  private kayit = new Map<THREE.Object3D, THREE.Quaternion>();
  /** Göz parıltısı (sinematograf: tek göz ekranda küçük; arkasında amber hale). */
  readonly gozIsik: THREE.Sprite;
  private gozMat: THREE.SpriteMaterial;

  constructor(private kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    this.gozMat = new THREE.SpriteMaterial({ map: haleDokusu(), color: 0xff8a00, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    this.gozIsik = new THREE.Sprite(this.gozMat);
    this.gozIsik.scale.setScalar(0.4);
    this.gurz.visible = false;
    kap.add(this.gurz);
    yukle().then((k) => {
      this.k = new Karistirici(k, kap, yerTutucu, DONGU);
      const m = this.k.m;
      this.tabanY = m.position.y;
      const al = (n: string) => m.getObjectByName(n) ?? null;
      const kol = (on: string) => [`${on}Arm`, `${on}ForeArm`, `${on}Hand`].map(al).filter((b): b is THREE.Object3D => !!b);
      this.solKol = kol('Left');
      this.sagKol = kol('Right');
      this.omurga = ['Spine', 'Spine1'].map(al).filter((b): b is THREE.Object3D => !!b);
      this.gogus = al('Spine2');
      this.kalca = al('Hips');
      this.bas = al('Head');
      this.omuz = al('RightArm');
      const bacak = (on: string) => [`${on}UpLeg`, `${on}Leg`, `${on}Foot`].map(al).filter((b): b is THREE.Object3D => !!b);
      this.sagBacak = bacak('Right');
      this.solBacak = bacak('Left');
      for (const b of [...this.solKol, ...this.sagKol, ...this.omurga, ...this.sagBacak, ...this.solBacak, this.bas, this.kalca]) if (b) this.kayit.set(b, b.quaternion.clone());
      m.updateMatrixWorld(true);
      const p = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());
      if (this.sagKol.length === 3) this.kolBoy = p(this.sagKol[0]).distanceTo(p(this.sagKol[1])) + p(this.sagKol[1]).distanceTo(p(this.sagKol[2]));
      // Yumruğun ortası (kemik uzayı, yumruk sabitleriyle).
      for (const [kemik, nesne, A] of [['RightHand', this.sagKavrama, 1], ['LeftHand', this.solKavrama, -1]] as const) {
        const b = al(kemik);
        if (!b) continue;
        nesne.position.set(A * -1.2 * EL_OLCEK, EL.eklem * EL_OLCEK, 0.2 * EL_OLCEK);
        b.add(nesne);
      }
      // Göz: miğfer yarığının hemen önü. Bağlama duruşunda göz hizasındaki en öndeki miğfer noktası.
      const hale = new THREE.Group();
      kemigeTak(m, 'Head', hale);
      const gozY = BOY * 0.93; // görsel denetçi: göz çizimde ve modelde boyun %93'ünde
      const basX = this.bas ? kap.worldToLocal(this.bas.getWorldPosition(new THREE.Vector3())).x : 0;
      const on = new THREE.Vector3(0, gozY, -Infinity), v = new THREE.Vector3();
      m.traverse((o) => {
        const sm = o as THREE.SkinnedMesh;
        if (!sm.isSkinnedMesh) return;
        const pos = sm.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          sm.applyBoneTransform(i, v.fromBufferAttribute(pos, i)).applyMatrix4(sm.matrixWorld);
          kap.worldToLocal(v);
          if (Math.abs(v.y - gozY) < 0.06 && Math.abs(v.x - basX) < 0.12 && v.z > on.z) on.copy(v);
        }
      });
      if (Number.isFinite(on.z)) this.gozIsik.position.copy(hale.worldToLocal(kap.localToWorld(on.add(new THREE.Vector3(0, 0, 0.04)))));
      hale.add(this.gozIsik);
      this.gurz.visible = true;
      this.hazir = true;
    }).catch(() => { /* yer tutucu kalır */ });
  }

  /** Göz parıltısı (0: sönük/kör, 1: olağan, 2+: açık, vur). */
  gozParla(g: number): void {
    // Sinematograf: olağanda 0,6 opaklık; açıkken çap ~0,9 m çevresinde nabız (görsel denetçi: olağanda küçük, koyu amber).
    this.gozMat.opacity = Math.min(1, g * 0.6);
    this.gozIsik.visible = g > 0.01;
    this.gozIsik.scale.setScalar(0.4 + 0.35 * Math.max(0, g - 1));
  }

  /**
   * durum ve oran p (uyarı/saldırı/geçiş 0–1); hiz: yerdeki hız; vurma: kızıl (yere vurma) mı;
   * basDon: kör dinlerken başın yana dönüşü (rad); dusus: ölünce öne düşüş (0–1).
   */
  guncelle(dt: number, durum: MalgunDurum, t: number, o: { vurma: boolean; ikinci: boolean; p: number; hiz: number; basDon: number; dusus: number; parlama: number }): void {
    const k = this.k;
    if (!k) return;
    let hedef = 'yuru';
    let tek: { ad: string; zaman: number; ani?: boolean } | null = null;
    const dur = { ad: 'yuru', zaman: DUR_KARE };
    const egik = { ad: 'vur', zaman: VUR_SON };
    let tutus: Tutus = 'yer';
    let dizHedef = 0;
    let savur = 0; // süpürme açısı (rad): − sağ-geri, + sol-ileri
    const ara = (a: number[], p: number) => a[0] + (a[1] - a[0]) * p;
    switch (durum) {
      case 'uyuyor': case 'bekle': case 'dinle':
        tek = dur;
        break;
      case 'yaklas':
        if (o.hiz > 0.2) { hedef = 'yuru'; tutus = 'omuz'; } else tek = dur;
        break;
      case 'gecis':
        // Doğrulur, gürzü başının üstüne kaldırıp indirir.
        tek = { ad: 'vur', zaman: ara(VUR_KALK, Math.sin(Math.min(1, o.p) * Math.PI)) };
        tutus = 'klip';
        break;
      case 'uyari':
        // İkinci vuruşta gömülü gürzü çekip çıkarır: eğik duruştan klibin kalkışına ağırlıkla geçer.
        if (o.vurma) { tek = o.ikinci ? { ad: 'vur2', zaman: ara([VUR_KALK[0] + 0.25, VUR_KALK[1]], o.p) } : { ad: 'vur', zaman: ara(VUR_KALK, o.p) }; tutus = 'klip'; }
        else { tek = dur; tutus = 'savur'; savur = -2.0 * Math.sin(Math.min(1, o.p) * Math.PI / 2); }
        break;
      case 'saldir':
        if (o.vurma) { tek = { ad: o.ikinci ? 'vur2' : 'vur', zaman: ara(VUR_IN, o.p) }; tutus = 'klip'; }
        else { tek = dur; tutus = 'savur'; savur = -2.0 + 3.3 * (1 - (1 - o.p) * (1 - o.p)); }
        break;
      case 'saplandi':
        // Yere vurmadan sonra gürz gömülü kalır, çekip çıkarır; süpürmeden sonra gürz önde iner.
        if (o.vurma) { tek = t < 0.55 ? egik : dur; tutus = t < 0.55 ? 'klip' : 'yer'; }
        else { tek = dur; tutus = t < 0.45 ? 'savur' : 'yer'; savur = 1.3; } // momentum: yayın sonunda bir an kalır
        break;
      case 'hucumUyari':
        tek = { ad: 'hucum', zaman: 0 };
        tutus = 'tek';
        break;
      case 'hucum':
        hedef = 'hucum';
        tutus = 'tek';
        break;
      case 'gozAcik': case 'diz':
        // Savuşturulunca (ya da can bitince) tek dize çöker, gövde dik, başı oyuncuya kalkar: göz erişilir.
        tek = dur;
        tutus = 'birak';
        dizHedef = 1;
        break;
      case 'tokezle':
        // Kör hücumun sonu: öne eğilip durur (diz çökmekten ayrı).
        tek = egik;
        tutus = 'birak';
        break;
      case 'olu':
        // Diz çökmüşken öne, yüzüstü yıkılır (düşerken gövde açılır, ağaç gibi devrilir).
        if (o.dusus > 0.15) hedef = 'yok'; else tek = egik; // düşerken bağlama duruşuna açılır (bacaklar düz)
        tutus = 'birak';
        break;
    }
    k.hizAyarla('yuru', THREE.MathUtils.clamp(o.hiz / DOGAL_YURU, 0.5, 1.6));
    k.hizAyarla('hucum', THREE.MathUtils.clamp(o.hiz / DOGAL_HUCUM, 0.3, 1));
    // Kod eklerini geri al: karıştırıcı değer değişmeyince kemiği yeniden yazmaz (sabit karede ekler birikirdi).
    for (const [b, q] of this.kayit) b.quaternion.copy(q);
    k.guncelle(dt, hedef, tek, o.parlama);
    for (const [b, q] of this.kayit) q.copy(b.quaternion);
    // Ölünce öne düşer (ayak ucunda döner, göğüs kalınlığı kadar yerden yukarıda); gürz yerde kalır.
    const d = o.dusus * o.dusus;
    k.m.rotation.x = d * 1.5;
    this.dizW += (dizHedef - this.dizW) * Math.min(1, dt * 8);
    k.m.position.y = this.tabanY + 0.4 * d - DIZ_IN * this.dizW;
    // Süpürmede ağırlık: kurulurken sağ (arka) ayağa, vururken sola (ön) kayar; kalça omuzdan önce döner.
    const kalcaAci = durum === 'saldir' && !o.vurma ? -2.0 + 3.3 * Math.min(1, o.p * 1.5) : savur;
    const kay = tutus === 'savur' ? 0.17 * Math.sin(kalcaAci) : 0;
    this.agirlik += (kay - this.agirlik) * Math.min(1, dt * 12);
    k.m.position.x = this.agirlik;
    this.kemikler(dt, tutus, savur, o.basDon, tutus === 'savur' ? kalcaAci : 0);
  }

  private kemikler(dt: number, tutus: Tutus, savur: number, basDon: number, kalcaAci: number): void {
    const k = this.k!;
    const m = k.m;
    // Süpürme: gövde kalçadan burulur (gürzden önce).
    if (kalcaAci !== 0 && this.kalca) dunyaDondur(this.kalca, Y, kalcaAci * 0.1);
    if (savur !== 0) for (const b of this.omurga) dunyaDondur(b, Y, savur * 0.3 - kalcaAci * 0.05);
    if (this.bas && basDon !== 0) dunyaDondur(this.bas, Y, basDon);
    if (this.dizW > 0.01) this.dizCok(this.dizW);
    m.updateMatrixWorld(true);
    const yerel = (n: THREE.Object3D) => this.kap.worldToLocal(n.getWorldPosition(new THREE.Vector3()));
    if (this.solKol.length < 3 || this.sagKol.length < 3 || !this.gogus || !this.omuz) return;
    const gogus = yerel(this.gogus);
    const sag = yerel(this.sagKavrama), sol = yerel(this.solKavrama);
    const tutma = new THREE.Vector3();
    const yon = new THREE.Vector3();
    const kalca = yerel(m.getObjectByName('Hips') ?? m);
    let iki = true, el = true;
    switch (tutus) {
      case 'yer': {
        // Bekleme: iki el kalça önünde, gürzün başı önde yerde.
        tutma.copy(kalca).add(new THREE.Vector3(0, -0.45, 0.75));
        const dy = THREE.MathUtils.clamp(-(tutma.y - 0.3) / (G.basUc - 0.15), -0.95, 0);
        yon.set(0, dy, Math.sqrt(1 - dy * dy));
        break;
      }
      case 'omuz': {
        // Yürürken sağ omuzda: kavrama göğüs önünde, sap omuzun üstünden geriye, baş sırtta.
        const om = yerel(this.omuz);
        tutma.copy(om).add(new THREE.Vector3(0.05, -0.1, 0.45));
        yon.set(0, 0.66, -0.75); // sap omuz ekleminin ~30 cm üstünden geçer (görsel denetçi)
        iki = false;
        break;
      }
      case 'klip': {
        // Klip ellerinden: kavrama sağ elde, sap göğüsten ellere doğru (tepede dik, vuruşta yere).
        tutma.copy(sag);
        yon.copy(sag).add(sol).multiplyScalar(0.5).sub(gogus);
        if (yon.lengthSq() < 1e-4) yon.set(0, 1, 0);
        yon.normalize();
        break;
      }
      case 'savur': {
        // Yatay yay: eller göğsün önünde açıyla döner, gürz dışarı bakar.
        const R = this.kolBoy * 0.7 + 0.25;
        const s = Math.sin(savur), c = Math.cos(savur);
        tutma.copy(gogus).add(new THREE.Vector3(s * R, -0.35, c * R));
        yon.set(s, 0.12, c).normalize();
        break;
      }
      case 'tek': {
        // Hücumda sağ elde, kalça yanında; sap geriye ve aşağı, baş geride sarkar.
        tutma.copy(yerel(this.omuz)).add(new THREE.Vector3(-0.1, -0.85 * this.kolBoy, 0.15));
        yon.set(0, -0.6, -0.8);
        iki = false;
        break;
      }
      case 'birak': {
        // Elden düşmüş: sağ yanında yerde yatar.
        tutma.set(-1.5, 0.27, 0.2);
        yon.set(-0.25, 0, 1).normalize();
        iki = false;
        el = false;
        break;
      }
    }
    // Baş yerin altına çok girmesin (vuruşta biraz gömülür).
    const uc = tutma.y + yon.y * G.basUc;
    if (uc < -0.2 && yon.y < 0) {
      const ist = (-0.2 - tutma.y) / G.basUc;
      const yat = Math.hypot(yon.x, yon.z) || 1;
      const yy = Math.max(-0.99, ist);
      const yatYeni = Math.sqrt(1 - yy * yy);
      yon.set(yon.x / yat * yatYeni, yy, yon.z / yat * yatYeni);
    }
    const yumusak = 1 - Math.exp(-(tutus === 'birak' ? 6 : 14) * dt);
    if (this.ilk) { this.yer.copy(tutma); this.yon.copy(yon); this.ilk = false; }
    this.yer.lerp(tutma, yumusak);
    this.yon.lerp(yon, yumusak).normalize();
    this.gurz.position.copy(this.yer);
    this.gurz.quaternion.setFromUnitVectors(Y, this.yon);

    // Eller sapa: sağ kavramada, sol dibe yakın.
    this.wSag += ((el ? 1 : 0) - this.wSag) * yumusak;
    this.wSol += ((iki ? 1 : 0) - this.wSol) * yumusak;
    if (this.wSag > 0.01) this.elKoy(this.sagKol, this.sagKavrama, this.kap.localToWorld(this.yer.clone()), this.wSag);
    if (this.wSol > 0.01) this.elKoy(this.solKol, this.solKavrama, this.kap.localToWorld(this.yer.clone().addScaledVector(this.yon, G.sol)), this.wSol);
  }

  /** Tek dize çöküş: kalça indi (guncelle), ayaklar yerde kalır; sol ayak önde, sağ diz yerde; gövde dik, baş yukarı. */
  private dizCok(w: number): void {
    const m = this.k!.m;
    m.updateMatrixWorld(true);
    const eks = new THREE.Vector3(1, 0, 0).transformDirection(this.kap.matrixWorld);
    const ayak = (b: THREE.Object3D[], ileri: number) => {
      if (b.length < 3) return;
      const p = this.kap.worldToLocal(b[2].getWorldPosition(new THREE.Vector3()));
      p.y += DIZ_IN * w;
      p.z += ileri * w;
      ikiKemikIK(b[0], b[1], b[2], this.kap.localToWorld(p));
    };
    ayak(this.solBacak, 0.35);
    ayak(this.sagBacak, -0.75);
    for (const b of this.omurga) dunyaDondur(b, eks, -0.25 * w);
    if (this.bas) dunyaDondur(this.bas, eks, -0.55 * w);
    m.updateMatrixWorld(true);
  }

  private elKoy(kol: THREE.Object3D[], kavrama: THREE.Object3D, hedef: THREE.Vector3, w: number): void {
    const sap = this.kap.localToWorld(this.yon.clone()).sub(this.kap.localToWorld(new THREE.Vector3())).normalize();
    for (let i = 0; i < ELK; i++) {
      elHizala(kol[2], sap, w);
      const g = kavrama.getWorldPosition(new THREE.Vector3());
      const bilek = kol[2].getWorldPosition(new THREE.Vector3());
      const ist = g.clone().lerp(hedef, w);
      ikiKemikIK(kol[0], kol[1], kol[2], ist.sub(g.sub(bilek)));
    }
  }
}

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
/** Yumruğun enine ekseni (el kemiğinin Z'si, yumruk sabitleriyle) sapa hizalanır. */
function elHizala(el: THREE.Object3D, sap: THREE.Vector3, w: number): void {
  el.updateMatrixWorld(true);
  const z = Z.clone().transformDirection(el.matrixWorld);
  const hedef = z.dot(sap) < 0 ? sap.clone().negate() : sap.clone();
  const dq = new THREE.Quaternion().setFromUnitVectors(z, hedef);
  if (w < 1) dq.slerp(new THREE.Quaternion(), 1 - w);
  const kq = el.getWorldQuaternion(new THREE.Quaternion());
  const eb = el.parent ? el.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
  el.quaternion.copy(eb.invert().multiply(dq).multiply(kq));
  el.updateMatrixWorld(true);
}
/** Kemiği dünya ekseni çevresinde döndürür (klip sonrası ek). */
function dunyaDondur(kemik: THREE.Object3D, eksen: THREE.Vector3, aci: number): void {
  const dq = new THREE.Quaternion().setFromAxisAngle(eksen, aci);
  const kq = kemik.getWorldQuaternion(new THREE.Quaternion());
  const eb = kemik.parent ? kemik.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
  kemik.quaternion.copy(eb.invert().multiply(dq).multiply(kq));
  kemik.updateMatrixWorld(true);
}

let hale: THREE.Texture | null = null;
function haleDokusu(): THREE.Texture {
  if (hale) return hale;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  hale = new THREE.CanvasTexture(c);
  return hale;
}
