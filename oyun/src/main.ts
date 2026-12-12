import * as THREE from 'three';
import { sahneKur } from './sahne';
import { Gosterge } from './gosterge';
import { surumKontrol } from './surum';
import { Kontrol } from './kontrol';
import { Oyuncu } from './oyuncu';

const tuval = document.getElementById('tuval') as HTMLCanvasElement;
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

surumKontrol(__SURUM__);
const gosterge = new Gosterge(renderer, scene, `sürüm ${__SURUM__} · ${__TARIH__}`);

const kontrol = new Kontrol();
const oyuncu = new Oyuncu(manas, kamera, scene);
const saat = new THREE.Clock();

function dongu(): void {
  const dt = Math.min(saat.getDelta(), 0.1);
  oyuncu.guncelle(dt, kontrol);

  gosterge.kareBasi();
  renderer.render(scene, kamera);
  gosterge.kareSonu();

  if (oyuncu.bekleyenDokunus.length) {
    const simdi = performance.now();
    for (const an of oyuncu.bekleyenDokunus) gosterge.dokunus(simdi - an);
    oyuncu.bekleyenDokunus = [];
  }
}

renderer.setAnimationLoop(dongu);

// Arka plana geçince dur, pil harcama.
document.addEventListener('visibilitychange', () => {
  renderer.setAnimationLoop(document.hidden ? null : dongu);
  saat.getDelta();
  if (!document.hidden) gosterge.devam();
});
