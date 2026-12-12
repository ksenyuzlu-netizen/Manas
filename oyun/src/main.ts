import * as THREE from 'three';
import { sahneKur } from './sahne';

const tuval = document.getElementById('tuval') as HTMLCanvasElement;
const bilgi = document.getElementById('bilgi') as HTMLDivElement;
const ipucu = document.getElementById('ipucu') as HTMLDivElement;

// Ana ekrandan (tam ekran) açılmadıysa ipucu göster.
const tamEkran =
  window.matchMedia('(display-mode: fullscreen)').matches ||
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
ipucu.hidden = tamEkran;

const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const { scene, manas } = sahneKur();
const kamera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);

function boyutla(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.updateProjectionMatrix();
}
window.addEventListener('resize', boyutla);
boyutla();

// Basit kare sayacı (ayrıntılı gösterge Adım 6.3'te).
let kare = 0;
let olcumBasi = performance.now();
let fps = 0;
const surumYazi = `sürüm ${__SURUM__} · ${__TARIH__}`;

const saat = new THREE.Clock();
let acı = 0;

function dongu(): void {
  const dt = Math.min(saat.getDelta(), 0.1);
  // Manas yurdun çevresinde yürür; kamera arkasından izler (yer tutucu).
  acı += dt * 0.25;
  manas.position.set(Math.cos(acı) * 6, 0, Math.sin(acı) * 6);
  manas.rotation.y = -acı;
  const ileri = new THREE.Vector3(-Math.sin(acı), 0, Math.cos(acı));
  kamera.position.copy(manas.position).addScaledVector(ileri, -5).add(new THREE.Vector3(0, 2.4, 0));
  kamera.lookAt(manas.position.x, 1.4, manas.position.z);

  renderer.render(scene, kamera);

  kare++;
  const simdi = performance.now();
  if (simdi - olcumBasi >= 500) {
    fps = Math.round((kare * 1000) / (simdi - olcumBasi));
    kare = 0;
    olcumBasi = simdi;
    bilgi.textContent = `${fps} FPS · ${surumYazi}`;
  }
}

renderer.setAnimationLoop(dongu);

// Arka plana geçince dur, pil harcama.
document.addEventListener('visibilitychange', () => {
  renderer.setAnimationLoop(document.hidden ? null : dongu);
  saat.getDelta();
});
