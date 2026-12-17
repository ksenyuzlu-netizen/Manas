import * as THREE from 'three';
import type { Kontrol } from '../../kontrol';
import type { Oyuncu } from '../../oyuncu';
import { BAKIS_MERKEZ, DKD, zeminY } from './harita';
import type { SaribelSahne } from './sahne';

/**
 * Kart 18: ④ bakış noktası ara sahnesi (kullanıcı seçimi #104: rampa bitince kısa ara sahne). Sinematografın çekimi, 7,0 sn:
 *  a) 0–1,2 sn yükselme: oyuncu kamerasından bakış noktasının 4,5 m gerisine, yerden 1,4 + 3 m (easeInOutSine);
 *  b) 1,2–3,2 sn DKD'ye dönüş: bakış 8 → 60 m, −2° ufka iner; kamera 1,5 m ileri, 0,9 m sağa; fov 55 → 48 (easeInOutCubic);
 *  c) 3,2–5,2 sn Beejin'de bekleme (0,05 m/sn sürüklenme); yer tutucu yazı "Beejin (yapımda)";
 *  d) 5,2–7,0 sn oyuncu kamerasına dönüş (easeInOutSine), fov 48 → 55.
 * Düşmanlar donar, oyuncu denetimi kapalı (oyuncu.ts); ekrana dokununca atlanır: 0,4 sn yumuşak dönüş.
 */
export const ARA_SURE = { a: 1.2, b: 3.2, c: 5.2, d: 7.0, atla: 0.4 } as const;

const sinus = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * THREE.MathUtils.clamp(u, 0, 1));
const kubik = (u: number) => { const x = THREE.MathUtils.clamp(u, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

export class AraSahne {
  etkin = false;
  /** Ara sahnenin zamanı (sn). */
  t = 0;
  /** Deneme için: atlandı mı. */
  atlandi = false;
  private atlaniyor = false;
  private cikis = 0; // atlanınca: kalan yumuşak dönüş süresi
  private cikisW = 1;
  private yazi = false;
  private oPoz = new THREE.Vector3();
  private oHedef = new THREE.Vector3();
  private cPoz = new THREE.Vector3();
  private cHedef = new THREE.Vector3();
  private v = new THREE.Vector3();
  /** Deneme için: son karedeki karışım (0 oyuncu kamerası, 1 ara sahne kamerası). */
  w = 0;

  constructor(private kontrol: Kontrol, private sahne: SaribelSahne, private bolum: { isikAdim(dt: number): void }) {}

  basla(): void {
    this.etkin = true;
    this.t = 0;
    this.atlaniyor = false;
    this.atlandi = false;
    this.yazi = false;
    this.kontrol.araSahneAc();
  }

  private bitir(): void {
    this.etkin = false;
    this.w = 0;
    this.kontrol.araSahneKapat();
  }

  /** Oyuncu kamerası bu karede hesaplanmış olarak gelir (oyuncu.ts); ara sahne onu kendi çekimiyle karıştırır. */
  guncelle(dt: number, kamera: THREE.PerspectiveCamera, o: Oyuncu): void {
    this.t += dt;
    this.bolum.isikAdim(dt);
    this.sahne.uzakGuncelle(kamera, true, true);
    if (this.kontrol.atla && !this.atlaniyor) { this.atlandi = this.atlaniyor = true; this.cikis = ARA_SURE.atla; this.cikisW = this.w; }
    this.kontrol.atla = false;
    // Oyuncu kamerası (bu karenin).
    this.oPoz.copy(kamera.position);
    kamera.getWorldDirection(this.v);
    this.oHedef.copy(kamera.position).addScaledVector(this.v, 10);

    const t = this.t, S = ARA_SURE;
    const yer = zeminY(BAKIS_MERKEZ.x, BAKIS_MERKEZ.z);
    const sag = { x: -DKD.z, z: DKD.x };
    const ub = kubik((t - S.a) / (S.b - S.a));
    const surukle = Math.max(0, t - S.b) * 0.05;
    const ileri = -4.5 + 1.5 * ub + surukle;
    this.cPoz.set(BAKIS_MERKEZ.x + DKD.x * ileri + sag.x * 0.9 * ub, yer + 1.4 + 3, BAKIS_MERKEZ.z + DKD.z * ileri + sag.z * 0.9 * ub);
    const bak = 8 + 52 * ub;
    const hy = THREE.MathUtils.lerp(yer + 1.6, this.cPoz.y - Math.tan((2 * Math.PI) / 180) * 60, ub);
    this.cHedef.set(BAKIS_MERKEZ.x + DKD.x * bak, hy, BAKIS_MERKEZ.z + DKD.z * bak);
    const fovC = THREE.MathUtils.lerp(55, 48, ub);

    let w = t < S.a ? sinus(t / S.a) : t < S.c ? 1 : sinus(1 - (t - S.c) / (S.d - S.c));
    if (this.atlaniyor) { this.cikis = Math.max(0, this.cikis - dt); w = this.cikisW * sinus(this.cikis / ARA_SURE.atla); }
    this.w = w;
    if (t >= S.b && !this.yazi && !this.atlaniyor) { this.yazi = true; o.savunma.metin('Beejin (yapımda)', '#efe4cc'); }

    kamera.position.lerpVectors(this.oPoz, this.cPoz, w);
    // Kamera yolu yerden ≥0,5 m (sinematograf).
    kamera.position.y = Math.max(kamera.position.y, zeminY(kamera.position.x, kamera.position.z) + 0.5);
    this.v.lerpVectors(this.oHedef, this.cHedef, w);
    kamera.lookAt(this.v);
    kamera.fov = THREE.MathUtils.lerp(kamera.fov, fovC, w);
    kamera.updateProjectionMatrix();

    if (this.atlaniyor ? this.cikis <= 0 : t >= S.d) this.bitir();
  }
}
