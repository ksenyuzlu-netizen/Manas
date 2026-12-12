// Adım 7.2: yer tutucu sesler kodla üretilir (Karar #45, seçenek A). Gerçek sesler Aşama 12'de.
// iPhone'da ses ancak bir dokunuştan sonra açılır; parmak kalkarken açıyoruz.
import { ayar } from './ayarlar';

let ctx: AudioContext | null = null;
let gurultu: AudioBuffer | null = null;

function ac(): void {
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
