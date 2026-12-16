import type { Carpisma } from './sahne';
import { alanSinirla, zeminVar, zeminY } from './bolumler/zemin';

/**
 * Kart 05 (U2a): sahnenin sabit engelleri (duvar, kaya, yurt, siper). Düşmanlar yalnız bunlara çarpar;
 * birbirlerinin ve oyuncunun dairesine değil (itişme ayrı iş). sahneKur ve Kocacaş arenası doldurur.
 * Yıkılan siperin kutusu yerinde -9999'a taşınır, bu yüzden liste referansla izlenir.
 */
export const statikEngeller: Carpisma[] = [];

/**
 * Yukarıdan bakışta r yarıçaplı daireyi engellerin dışına iter (daire-daire, daire-kutu; iki tur).
 * p yerinde değişir (THREE.Vector3 de olur). Yeni nesne yaratmaz: kare başı çöp yok.
 */
export function carpismaCoz(p: { x: number; y?: number; z: number }, r: number, liste: readonly Carpisma[]): void {
  for (let tur = 0; tur < 2; tur++) {
    for (const c of liste) {
      if (c.tur === 'daire') {
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const en = c.r + r;
        if (dx * dx + dz * dz >= en * en) continue;
        const d = Math.hypot(dx, dz);
        if (d < 1e-6) { p.x = c.x + en; continue; }
        p.x = c.x + (dx / d) * en;
        p.z = c.z + (dz / d) * en;
      } else {
        const yx = Math.min(Math.max(p.x, c.x1), c.x2);
        const yz = Math.min(Math.max(p.z, c.z1), c.z2);
        const dx = p.x - yx;
        const dz = p.z - yz;
        if (dx * dx + dz * dz >= r * r) continue;
        const d = Math.hypot(dx, dz);
        if (d > 1e-6) {
          p.x = yx + (dx / d) * r;
          p.z = yz + (dz / d) * r;
        } else {
          // Kutunun içinde: en yakın kenardan çık.
          const sol = p.x - (c.x1 - r);
          const sag = c.x2 + r - p.x;
          const on = p.z - (c.z1 - r);
          const arka = c.z2 + r - p.z;
          const enAz = Math.min(sol, sag, on, arka);
          if (enAz === sol) p.x = c.x1 - r;
          else if (enAz === sag) p.x = c.x2 + r;
          else if (enAz === on) p.z = c.z1 - r;
          else p.z = c.z2 + r;
        }
      }
    }
  }
  // Kart 17: bölüm kancası (deneme alanında yok): yürünebilir alanın dışına çıkmaz, yere oturur.
  if (zeminVar()) {
    alanSinirla(p, r);
    if (p.y !== undefined) p.y = zeminY(p.x, p.z);
  }
}
