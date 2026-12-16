import type { Bolum } from '../bolum';
import { Yagmaci } from '../../dusman';
import { Kurt } from '../../kurt';
import { Gozcu } from '../../gozcu';
import { Kalkanli } from '../../kalkanli';
import { Uzakci } from '../../uzakci';
import { Malgun } from '../../malgun';
import { Kocacas } from '../../kocacas';
import { Albarsti } from '../../albarsti';

/**
 * Kart 17: "Deneme alanı" bölümü. Sahne `sahne.ts` (sahneKur), düşmanlar aşağıda; ikisi de Kart 17 öncesiyle birebir aynı.
 * Kurucu çağrılarının sırası değiştirilmez (tohumlu Math.random dizisi; deneme setinin parmak izi).
 */
export const DENEME_BOLUMU: Bolum = {
  kimlik: 'deneme',
  dogusYeri: () => ({ x: 0, z: 3, yon: 0 }),
  dusmanKur({ oyuncu: o, sahne, carpismalar, engeller, kamera }) {
    // 7.4a: ilk düşman, yaya at yağmacısı. Başlangıçta sağda, ~11 m ötede.
    // 7.4b: üçlü grup; aynı anda en çok 2'si saldırır (4.3).
    for (const [i, ev] of ([[-11, 2], [-12.2, 3.8], [-12.2, 0.2]] as const).entries()) {
      o.yagmacilar.push(new Yagmaci(`yağmacı ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar));
    }
    // 7.5a: kurt sürüsü, başlangıcın önünde ~16 m ötede (kuklaların arkasında). Hak yağmacılarla ortak.
    for (const [i, ev] of ([[-1.5, 19], [1.5, 19.5], [0, 21], [0, 19.8]] as const).entries()) {
      new Kurt(i === 3 ? 'boz önder' : `kurt ${i + 1}`, i === 3, { x: ev[0], z: ev[1] }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.suru);
    }
    // 7.5b: ot tarlasının ötesinde iki gözcü devriye gezer; boru sesine kamptaki iki yağmacı koşar.
    for (const [i, ev] of ([[28, -1], [28, 2]] as const).entries()) {
      o.yagmacilar.push(new Yagmaci(`kamp yağmacısı ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar));
    }
    new Gozcu('gözcü 1', { x: 17.5, z: -6 }, { x: 17.5, z: 3 }, sahne, carpismalar, o.savas, o.yagmacilar, o.gozculer);
    new Gozcu('gözcü 2', { x: 10, z: -9.5 }, { x: 16, z: -9.5 }, sahne, carpismalar, o.savas, o.yagmacilar, o.gozculer);
    // 7.5c: kalkanlı mızrakçı ve yanında bir yağmacı (birbirinin zayıf yanını kapatsınlar). Başlangıcın arkasında.
    o.yagmacilar.push(new Yagmaci('yağmacı (kalkanlının yanında)', { x: 5, z: -10.5 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar));
    o.kalkanlilar.push(new Kalkanli('kalkanlı mızrakçı', { x: 3, z: -9 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar));
    // 7.5d: okçu ve tüfekçi, önlerinde bir yağmacı. Yurdun arkasında (−x, −z).
    o.yagmacilar.push(new Yagmaci('yağmacı (okçuların önünde)', { x: -9, z: -12 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar));
    o.uzakcilar.push(new Uzakci('okçu', 'okcu', { x: -10, z: -17 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.yagmacilar, o.hak));
    o.uzakcilar.push(new Uzakci('tüfekçi', 'tufekci', { x: -13.5, z: -14 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.yagmacilar, o.hak));
    // 7.6a: Malgun arenası (sağ önde, ~35 m). Önce 3 koruma (destandaki kırk gözcünün yerine), dev arkada bekler.
    for (const [i, ev] of ([[-27, 21], [-30, 20.5], [-33, 21]] as const).entries()) {
      const y = new Yagmaci(`Malgun'un koruması ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.malgunKorumalari);
      o.malgunKorumalari.push(y);
      o.yagmacilar.push(y);
    }
    o.malgun = new Malgun({ x: -30, z: 28 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.malgunKorumalari);
    // 7.6b: Kocacaş arenası (sol önde, sur boyu; giriş 25, 18).
    o.kocacas = new Kocacas(sahne, carpismalar, engeller, o.savas, o.savunma, kamera);
    // 7.6c: Albarstı, karlı geçit (ileride; giriş -5, 44).
    o.albarsti = new Albarsti(sahne, carpismalar, o.savas, o.savunma, kamera);
  },
};
