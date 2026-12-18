import { cfg } from "./settings";
import { g, state as a } from "./game";
let ctx: AudioContext,
  noise: AudioBuffer,
  next = 0;
export function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
}
function tone(
  hz: number,
  d: number,
  v: number,
  x = 4,
  delay = 0,
  rough = false,
  end = hz * 0.24,
) {
  if (!ctx || !v) return;
  const now = ctx.currentTime + delay,
    amp = ctx.createGain(),
    pan = ctx.createStereoPanner();
  pan.pan.value = Math.max(-1, Math.min(1, x / 5 - 0.8));
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(v, now + 0.013);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + d);
  amp.connect(pan).connect(ctx.destination);
  if (rough) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(hz, now);
    filter.frequency.exponentialRampToValueAtTime(end, now + d);
    src.buffer = noise;
    src.loop = true;
    src.connect(filter).connect(amp);
    src.start(now);
    src.stop(now + d);
  } else {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(hz, now);
    osc.frequency.exponentialRampToValueAtTime(end, now + d);
    osc.connect(amp);
    osc.start(now);
    osc.stop(now + d);
  }
}
export function wet(k: number, x = 4) {
  const v = cfg.volume * (0.7 + g[72] / 170);
  tone(86 + k * 23, 0.22, v * 0.29, x);
  tone(
    (k === 3 ? 4200 : 970) + Math.random() * 500,
    0.24,
    v * 0.5,
    x,
    0.018,
    true,
  );
  if (cfg.gore) {
    tone(3450, 0.15, v * 0.21, x, 0.07, true);
    tone(490, 0.33, v * 0.23, x, 0.09, true);
    if (k === 6) tone(870, 0.46, v * 0.095, x, 0, false, 250);
  }
}
export function rev(k: number) {
  const f = [108, 66, 240, 1350, 688, 495, 155, 48][k];
  for (let i = 0; i < 12; i++)
    tone(
      f + Math.random() * f,
      0.28,
      cfg.volume * 0.19,
      i * 0.7,
      i * (cfg.skip ? 0.01 : 0.122),
      k !== 4 && k !== 7,
      f * 2,
    );
}
export function tension() {
  if (a.time < next) return;
  next = a.time + 1.18 - a.fill * 0.77;
  tone(73, 0.29, cfg.music * 0.36);
  tone(66, 0.23, cfg.music * 0.23, 4, 0.16);
  tone(40 + g[72] * 0.08, 1.6, cfg.music * 0.18, 4, 0, false, 31);
  if (Math.random() < a.fill * 0.52 && cfg.gore) {
    tone(1300, 0.84, cfg.music * 0.17, Math.random() * 8, 0.12, true);
    tone(485, 1.12, cfg.music * 0.033, 2, 0.12, false, 230);
  }
}
