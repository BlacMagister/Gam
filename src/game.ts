export const $ = (id: string) => document.getElementById(id)!;
interface Rules {
  memory: WebAssembly.Memory;
  start(seed: number): number;
  valid(s: number, x: number, y: number): number;
  place(s: number, x: number, y: number): number;
  power(k: number, at: number): number;
  _initialize?(): void;
}
export let rules: Rules, g: Int32Array;
export const old = new Int32Array(140);
export async function init() {
  const { instance } = await WebAssembly.instantiateStreaming(
    fetch("./rules.wasm"),
  );
  rules = instance.exports as unknown as Rules;
  rules._initialize?.();
  reset();
}
export function reset() {
  g = new Int32Array(
    rules.memory.buffer,
    rules.start(crypto.getRandomValues(new Uint32Array(1))[0]),
    140,
  );
}
export const state = {
  paused: true,
  busy: false,
  slot: -1,
  x: 0,
  y: 0,
  mx: 0,
  my: 0,
  armed: -1,
  fill: 0,
  time: 0,
};
export const pos = { left: 0, top: 0, u: 0, tray: 0 };
export function measure() {
  const r = $("slab").getBoundingClientRect(),
    t = $("tray").getBoundingClientRect();
  Object.assign(pos, {
    left: r.left,
    top: r.top,
    u: r.width / 8,
    tray: ((t.top + t.height / 2 - r.top) * 8) / r.width,
  });
}
export function size(s: number) {
  let w = 0,
    h = 0;
  for (let i = 0; i < 16; i++)
    if ((s >> i) & 1) {
      w = Math.max(w, (i % 4) + 1);
      h = 1 + (i >> 2);
    }
  return w + h * 10;
}
export function input(
  move: (k: number, at: number) => void,
  sound: (n: number) => void,
) {
  let pointer = -1;
  function track(e: PointerEvent) {
    const a = state,
      p = pos;
    a.mx = (e.clientX - p.left) / p.u;
    a.my = (e.clientY - p.top) / p.u;
    if (a.slot < 0 || e.pointerId !== pointer) return;
    const z = size(g[64 + a.slot]);
    a.x = Math.round(a.mx - (z % 10) / 2);
    a.y = Math.round(
      a.my - Math.floor(z / 10) / 2 - (e.pointerType === "touch" ? 1.15 : 0),
    );
  }
  window.addEventListener("pointermove", track);
  $("stage").onpointerdown = (e) => {
    if (state.paused || state.busy || pointer >= 0) return;
    track(e);
    const { mx, my, armed } = state;
    if (armed >= 0 && mx >= 0 && mx < 8 && my >= 0 && my < 8) {
      move(armed, Math.floor(my) * 8 + Math.floor(mx));
      return;
    }
    const slot = Math.floor((mx * 3) / 8);
    if (my > 8 && slot >= 0 && slot < 3 && g[64 + slot]) {
      pointer = e.pointerId;
      $("stage").setPointerCapture(pointer);
      state.slot = slot;
      state.armed = -1;
      track(e);
      sound(g[67 + slot]);
    }
  };
  window.onpointerup = (e) => {
    if (e.pointerId !== pointer) return;
    track(e);
    if (
      !state.paused &&
      !state.busy &&
      rules.valid(state.slot, state.x, state.y)
    )
      move(-1, 0);
    state.slot = pointer = -1;
  };
  window.onpointercancel = () => (state.slot = pointer = -1);
  window.onblur = () => (state.slot = pointer = -1);
}
// Keep the original instanced surfaces visible until the blade reaches them.
export const waiting = new Uint8Array(64);
export const cell = (i: number) => waiting[i] || g[i];
