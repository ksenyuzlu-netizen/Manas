// Adım 7.2: yer tutucu sesler kodla üretilir (Karar #45, seçenek A). Gerçek sesler Aşama 12'de.
// iPhone'da ses ancak bir dokunuştan sonra açılır; parmak kalkarken açıyoruz.
import { ayar } from './ayarlar';

let ctx: AudioContext | null = null;
let gurultu: AudioBuffer | null = null;
/** Kart 23: oyuncu menüsü açıkken ses askıda; menüdeki dokunuşlar sesi yeniden açmaz. */
let askida = false;

function ac(): void {
  if (askida) return;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    // 1 saniyelik beyaz gürültü: savuruş ve çarpma sesinin hammaddesi.
    gurultu = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = gurultu.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Sessiz bir ses çalmak kilidi açar.
    const b = ctx.createBufferSource();
    b.buffer = ctx.createBuffer(1, 1, 22050);
    b.connect(ctx.destination);
    b.start();
  }
  if (ctx.state !== 'running') void ctx.resume();
}

/** Kart 23: menü açılınca ses askıya alınır. */
export function sesAskiya(): void {
  askida = true;
  if (ctx && ctx.state === 'running') void ctx.suspend();
}

/** Kart 23: menü kapanınca (Devam dokunuşunun içinde: iOS kullanıcı hareketi ister) ses sürer. */
export function sesDevam(): void {
  askida = false;
  if (ctx && ctx.state !== 'running') void ctx.resume();
}

export function sesHazirla(): void {
  for (const olay of ['touchend', 'pointerup', 'click']) document.addEventListener(olay, ac, { capture: true });
}

export function sesDurumu(): string {
  if (!ctx) return 'kapalı (bir yere dokun)';
  return ctx.state === 'running' ? 'açık (sessiz modda duyulmaz)' : `bekliyor (${ctx.state})`;
}

/** Savuruş "vuş": bant geçiren süzgeç gürültü üzerinde aşağı kayar. guc: 1 hafif, 2 ağır. */
export function savurusSesi(guc: number): void {
  if (!ctx || !gurultu || ctx.state !== 'running' || ayar.ses <= 0) return;
  const t = ctx.currentTime;
  const sure = guc > 1 ? 0.32 : 0.2;
  const k = ctx.createBufferSource();
  k.buffer = gurultu;
  const s = ctx.createBiquadFilter();
  s.type = 'bandpass';
  s.Q.value = 1.2;
  s.frequency.setValueAtTime(guc > 1 ? 1400 : 2200, t);
  s.frequency.exponentialRampToValueAtTime(guc > 1 ? 300 : 600, t + sure);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35 * ayar.ses, t + sure * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  k.connect(s).connect(g).connect(ctx.destination);
  k.start(t, Math.random() * 0.5, sure);
}

/** Çarpma "küt": inen bir alçak ton + kısa boğuk gürültü. guc: 1 hafif, 2 ağır, 3 zincir sonu. */
export function vurusSesi(guc: number): void {
  if (!ctx || !gurultu || ctx.state !== 'running' || ayar.ses <= 0) return;
  const t = ctx.currentTime;
  const sure = 0.12 + guc * 0.06;
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(150 - guc * 20, t);
  o.frequency.exponentialRampToValueAtTime(45, t + sure);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.6 * ayar.ses, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(og).connect(ctx.destination);
  o.start(t);
  o.stop(t + sure);

  const k = ctx.createBufferSource();
  k.buffer = gurultu;
  const s = ctx.createBiquadFilter();
  s.type = 'lowpass';
  s.frequency.value = 900 + guc * 300;
  const kg = ctx.createGain();
  kg.gain.setValueAtTime(0.5 * ayar.ses, t);
  kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  k.connect(s).connect(kg).connect(ctx.destination);
  k.start(t, Math.random() * 0.5, 0.1);
}

function hazir(): AudioContext | null {
  if (!ctx || !gurultu || ctx.state !== 'running' || ayar.ses <= 0) return null;
  return ctx;
}

/** Ton: sinüs/üçgen, inişli. */
function ton(c: AudioContext, tur: OscillatorType, f1: number, f2: number, sure: number, guc: number, gecikme = 0): void {
  const t = c.currentTime + gecikme;
  const o = c.createOscillator();
  o.type = tur;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + sure);
  const g = c.createGain();
  g.gain.setValueAtTime(guc * ayar.ses, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + sure);
}

/** Karar #35: savuşturulabilir uyarı, ince "çın". */
export function cinSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'sine', 2350, 2300, 0.45, 0.18);
  ton(c, 'sine', 3520, 3480, 0.3, 0.08);
}

/** Karar #35: savuşturulamaz uyarı, derin ses. */
export function derinSes(): void {
  const c = hazir();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(70, t);
  o.frequency.linearRampToValueAtTime(55, t + 0.55);
  const s = c.createBiquadFilter();
  s.type = 'lowpass';
  s.frequency.value = 400;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5 * ayar.ses, t + 0.06);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(s).connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 0.6);
}

/** Savuşturma: metal çınlaması. */
export function savusturmaSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'triangle', 1180, 1100, 0.35, 0.3);
  ton(c, 'triangle', 1770, 1700, 0.25, 0.18);
  vurusSesi(1);
}

/** Korunma: boğuk tahta-metal. */
export function korunmaSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'triangle', 520, 380, 0.15, 0.25);
}

/** 7.5a: sürü dağılırken uluma (yer tutucu; gerçek ses Aşama 12'de). */
export function ulumaSesi(): void {
  const c = hazir();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(330, t);
  o.frequency.linearRampToValueAtTime(560, t + 0.5);
  o.frequency.linearRampToValueAtTime(520, t + 1.2);
  o.frequency.linearRampToValueAtTime(380, t + 1.7);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25 * ayar.ses, t + 0.3);
  g.gain.setValueAtTime(0.25 * ayar.ses, t + 1.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 1.8);
}

/** 7.5b: gözcünün borusu (yer tutucu; gerçek ses Aşama 12'de). */
export function boruSesi(): void {
  const c = hazir();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(180, t);
  o.frequency.linearRampToValueAtTime(205, t + 0.25);
  o.frequency.setValueAtTime(205, t + 1.1);
  o.frequency.linearRampToValueAtTime(170, t + 1.5);
  const s = c.createBiquadFilter();
  s.type = 'lowpass';
  s.frequency.value = 900;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35 * ayar.ses, t + 0.15);
  g.gain.setValueAtTime(0.35 * ayar.ses, t + 1.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
  o.connect(s).connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 1.5);
}

/** 7.5b: gözcü şüphelenince kısa, yumuşak bir ses. */
export function supheSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'sine', 620, 520, 0.18, 0.12);
  ton(c, 'sine', 780, 700, 0.16, 0.06, 0.12);
}

/** 7.5c: vuruş kalkana geldi: tok ses (yer tutucu). */
export function kalkanSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'triangle', 170, 110, 0.16, 0.45);
  ton(c, 'square', 900, 700, 0.06, 0.05);
}

/** 7.5c: kalkan kırıldı. */
export function kalkanKirildiSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'sawtooth', 240, 60, 0.4, 0.3);
  ton(c, 'triangle', 1300, 500, 0.25, 0.1, 0.03);
}

/** 7.5d: yay bırakıldı (yer tutucu). */
export function yaySesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'triangle', 320, 140, 0.18, 0.22);
}

/** 7.5d: tüfek atışı: kısa, sert gürültü patlaması + alçak gümbürtü (yer tutucu). */
export function tufekSesi(): void {
  if (!ctx || !gurultu || ctx.state !== 'running' || ayar.ses <= 0) return;
  const t = ctx.currentTime;
  const k = ctx.createBufferSource();
  k.buffer = gurultu;
  const s = ctx.createBiquadFilter();
  s.type = 'lowpass';
  s.frequency.setValueAtTime(5000, t);
  s.frequency.exponentialRampToValueAtTime(300, t + 0.4);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.9 * ayar.ses, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  k.connect(s).connect(g).connect(ctx.destination);
  k.start(t, Math.random() * 0.4, 0.45);
  ton(ctx, 'sine', 90, 40, 0.35, 0.5);
}

/** 7.7b: Almambet'in "Arkanda!" seslenişi (yer tutucu: iki kısa, yükselen ton; gerçek ses Aşama 12). */
export function seslenmeSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'triangle', 440, 520, 0.22, 0.14);
  ton(c, 'triangle', 590, 660, 0.22, 0.16, 0.15);
}

/** 7.7b: hava taşı: rüzgâr uğultusu (yer tutucu). */
export function ruzgarSesi(): void {
  const c = hazir();
  if (!c) return;
  ton(c, 'sine', 180, 120, 0.25, 1.2);
  ton(c, 'sine', 1400, 900, 0.06, 1.0, 0.1);
}

/** Kart 09 (U4): düşmanın kısa, boğuk bağırışı (yer tutucu; gerçek seslendirme Aşama 12). Tek kaynak: alçak geçiren
 *  süzgeçten gürültü + inen alçak ton; ses düzeyi düşük. Aynı anda en çok bir bağırış (kisilik.ts bagir). */
export function bagirisSesi(): void {
  if (!ctx || !gurultu || ctx.state !== 'running' || ayar.ses <= 0) return;
  const t = ctx.currentTime;
  const sure = 0.28;
  const k = ctx.createBufferSource();
  k.buffer = gurultu;
  const s = ctx.createBiquadFilter();
  s.type = 'lowpass';
  s.frequency.setValueAtTime(700, t);
  s.frequency.exponentialRampToValueAtTime(260, t + sure);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09 * ayar.ses, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  k.connect(s).connect(g).connect(ctx.destination);
  k.start(t, Math.random() * 0.5, sure);
  ton(ctx, 'sawtooth', 170, 115, sure, 0.035);
}
