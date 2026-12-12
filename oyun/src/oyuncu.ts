import * as THREE from 'three';
import type { Kontrol, Tus } from './kontrol';

// Deneme oyuncusu: joystick ile yürür, tuşlara basit görsel tepki verir (gerçek dövüş sonraki aşamalarda).
const HIZ = 5; // m/sn, joystick sonuna kadar
const DONUS = 12; // yüze dönüş hızı
const KAMERA_UZAKLIK = 5;
const KAMERA_YUKSEKLIK = 2.2;
const GERI_DONUS_BEKLE = 2000; // ms, 4.7: elle oynandıktan 2 sn sonra arkaya döner

export class Oyuncu {
  private yon = 0; // karakterin baktığı yön (radyan, y ekseni)
  private kamYaw = Math.PI; // kameranın karakter çevresindeki açısı
  private kamPitch = 0.25;
  private vurusSure = 0;
  private kacinSure = 0;
  private kacinYon = new THREE.Vector3();
  private halka: THREE.Mesh;
  private halkaSure = 0;
  private parilti: THREE.PointLight;
  private pariltiSure = 0;
  /** Tuşa basıldığı an → bu karede çizilecek tepkiler; gecikme ölçümü için. */
  bekleyenDokunus: number[] = [];

  constructor(
    private govde: THREE.Group,
    private kamera: THREE.PerspectiveCamera,
    sahne: THREE.Scene,
  ) {
    this.halka = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.75, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }),
    );
    this.halka.rotation.x = -Math.PI / 2;
    this.halka.visible = false;
    sahne.add(this.halka);
    this.parilti = new THREE.PointLight(0xf2c85b, 0, 8);
    sahne.add(this.parilti);
    this.govde.position.set(0, 0, 3);
  }

  /** Kayıt için: kapsülün yeri ve yönü. */
  konumAl(): { x: number; z: number; yon: number } {
    return { x: this.govde.position.x, z: this.govde.position.z, yon: this.yon };
  }

  konumKoy(k: { x: number; z: number; yon: number }): void {
    this.govde.position.set(k.x, 0, k.z);
    this.yon = k.yon;
    this.kamYaw = k.yon + Math.PI;
  }

  guncelle(dt: number, k: Kontrol): void {
    // Kamera: sürükleme açıyı değiştirir; bırakınca 2 sn sonra karakterin arkasına yumuşakça döner.
    const s = k.kameraSurukleAl();
    this.kamYaw -= s.x * 0.006;
    this.kamPitch = THREE.MathUtils.clamp(this.kamPitch + s.y * 0.004, -0.1, 0.9);
    const elleBos = performance.now() - k.kameraSonDokunus > GERI_DONUS_BEKLE;

    // Hareket kameraya göre: joystick yukarı = kameranın baktığı yön.
    const ileri = new THREE.Vector3(-Math.sin(this.kamYaw), 0, -Math.cos(this.kamYaw));
    const sag = new THREE.Vector3(-ileri.z, 0, ileri.x);
    const istek = ileri.multiplyScalar(k.hareket.y).add(sag.multiplyScalar(k.hareket.x));
    const buyukluk = Math.min(1, istek.length());

    for (const [tus, an] of k.basilanlar()) {
      this.tusTepkisi(tus, buyukluk > 0 ? istek.clone().normalize() : null);
      this.bekleyenDokunus.push(an);
    }

    if (this.kacinSure > 0) {
      this.kacinSure -= dt;
      this.govde.position.addScaledVector(this.kacinYon, (dt * 3) / 0.3); // 0,3 sn'de 3 m
    } else if (buyukluk > 0) {
      this.govde.position.addScaledVector(istek.normalize(), HIZ * buyukluk * dt);
      const hedef = Math.atan2(istek.x, istek.z);
      let fark = hedef - this.yon;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      this.yon += fark * Math.min(1, DONUS * dt);
    }
    this.govde.rotation.y = this.yon;

    if (elleBos) {
      // Kameranın arkada olacağı açı: karakterin yönünün tersi.
      const arka = this.yon + Math.PI;
      let fark = arka - this.kamYaw;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      const hiz = buyukluk > 0 ? 2.5 : 1.2;
      this.kamYaw += fark * Math.min(1, hiz * dt);
      this.kamPitch += (0.25 - this.kamPitch) * Math.min(1, dt);
    }

    // Tepkiler
    if (this.vurusSure > 0) {
      this.vurusSure -= dt;
      this.govde.rotation.z = Math.sin((this.vurusSure / 0.25) * Math.PI * 3) * 0.25;
    } else this.govde.rotation.z = 0;
    if (this.halkaSure > 0) {
      this.halkaSure -= dt;
      const t = 1 - this.halkaSure / 0.3;
      this.halka.position.set(this.govde.position.x, 0.05, this.govde.position.z);
      this.halka.scale.setScalar(1 + t * 1.5);
      (this.halka.material as THREE.MeshBasicMaterial).opacity = 1 - t;
    } else this.halka.visible = false;
    if (this.pariltiSure > 0) {
      this.pariltiSure -= dt;
      this.parilti.position.set(this.govde.position.x, 1.5, this.govde.position.z);
      this.parilti.intensity = 40 * (this.pariltiSure / 0.5);
    } else this.parilti.intensity = 0;

    // Kamera konumu
    const p = this.govde.position;
    const yatay = KAMERA_UZAKLIK * Math.cos(this.kamPitch);
    this.kamera.position.set(
      p.x + Math.sin(this.kamYaw) * yatay,
      p.y + KAMERA_YUKSEKLIK + KAMERA_UZAKLIK * Math.sin(this.kamPitch) - 1,
      p.z + Math.cos(this.kamYaw) * yatay,
    );
    this.kamera.lookAt(p.x, p.y + 1.4, p.z);
  }

  private tusTepkisi(tus: Tus, gidis: THREE.Vector3 | null): void {
    if (tus === 'vurus') this.vurusSure = 0.25;
    else if (tus === 'kacin') {
      this.kacinSure = 0.3;
      // Gidilen yöne; dururken geriye.
      if (gidis) this.kacinYon.copy(gidis);
      else this.kacinYon.set(-Math.sin(this.yon), 0, -Math.cos(this.yon));
    } else if (tus === 'savustur') {
      this.halkaSure = 0.3;
      this.halka.visible = true;
    } else this.pariltiSure = 0.5;
  }
}
