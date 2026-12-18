import { fit, adapt } from "./profile";
import "./style.css";
import { $, init, g, old, rules, state as a, input, pos } from "./game";
import { scene, draw, resize, renderer } from "./view";
import { stream } from "./specimens";
import { fx, resolution } from "./grade";
import { cfg, blood } from "./settings";
import { c, bootSim, queue, cuts, step, showDrops, spray, blade } from "./cut";
import { cinema } from "./powers";
import { pulse } from "./flesh";
import { audio, wet, tension, rev } from "./audio";
import { hud, message, ui, dead } from "./ui";
import { atmosphere, backdrop, life } from "./wall";
let death = -1,
  ending = 0,
  last = 0,
  acc = 0,
  scare = 0;
const words = [
  "Butchered",
  "Devastating",
  "Massacre",
  "Annihilated",
  "Goregasm",
];
function move(k: number, at: number) {
  old.set(g);
  if (k < 0) {
    const shape = g[64 + a.slot],
      type = g[67 + a.slot];
    if (!rules.place(a.slot, a.x, a.y)) return;
    wet(type, a.x);
    for (let i = 0; i < 16; i++)
      if ((shape >> i) & 1) {
        const x = a.x + (i % 4),
          y = a.y + (i >> 2),
          id = y * 8 + x;
        old[id] = type;
        pulse[id] = a.time;
        spray(x + 0.5, y + 0.5, type, x % 2 ? 0 : 3, 0.28);
      }
    if (g[73]) {
      queue(-1, 0);
      message(words[Math.min(4, g[71] - 1)] + " +" + (g[70] - old[70]));
      fx.hit = 0.1;
    } else message("+" + (g[70] - old[70]));
  } else {
    if (!rules.power(k, at)) {
      message("No target");
      return;
    }
    cfg.unlocked |= 1 << k;
    queue(k, at);
    rev(k);
  }
  a.armed = -1;
  hud();
  if (a.fill > 0.72 && cfg.scare && !cfg.safe && Math.random() < 0.23) {
    scare = a.time + 0.36;
    wet(6);
  }
}
function endingScene(t: number) {
  c.save();
  c.fillStyle = "#0e0404";
  c.strokeStyle = cfg.gore ? blood() : "#65483d";
  const w = Math.min(1, t / 1.52);
  if (ending < 2) {
    for (const sign of [-1, 1]) {
      c.save();
      c.translate(4, 4);
      if (ending === 0) c.rotate(Math.PI / 2);
      c.scale(1, sign);
      c.fillRect(-30, -30, 60, 25 + 5 * w);
      c.fillStyle = "#f5d5a2";
      for (let j = -14; j < 14; j++) {
        const y = -5 + w * 5;
        c.beginPath();
        c.moveTo(j, y - 0.4);
        c.lineTo(j + 0.55, y + 1 + Math.cos(j) * 0.4);
        c.lineTo(j + 1, y - 0.4);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.restore();
    }
  } else if (ending === 2) {
    c.beginPath();
    c.ellipse(4, 4, 4 * w, 7, 0, 0, 7);
    c.fill();
    c.stroke();
    if (cfg.gore)
      for (let j = 0; j < 16; j++) {
        c.fillStyle = j % 2 ? blood() : "#842433";
        c.beginPath();
        c.ellipse(
          4 + Math.sin(j) * w * 3,
          12 * w - j * 0.47,
          0.48,
          0.85,
          j,
          0,
          7,
        );
        c.fill();
      }
  } else {
    c.globalAlpha = w;
    c.fillRect(-30, -30, 68, 68);
    blade(0, 4, 12 * w - 5, -0.4, 6);
  }
  c.restore();
  if (t > 1.75) {
    death = -1;
    a.busy = false;
    dead();
  }
}
function layout() {
  resize();
  backdrop();
  const canvas = $("fx") as HTMLCanvasElement;
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  fit();
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) * 0.001);
  last = now;
  if (a.paused) return;
  fx.hit = Math.max(0, fx.hit - dt);
  acc += dt * (fx.hit > 0 ? 0.2 : 1);
  while (acc >= 1 / 60) {
    acc -= 1 / 60;
    a.time += 1 / 60;
    step();
    fx.kick *= 0.78;
  }
  atmosphere();
  life(dt);
  showDrops();
  if (death < 0) cuts(wet, cinema);
  if (!a.busy && g[75]) {
    a.busy = true;
    death = a.time;
    ending = Math.floor(Math.random() * 4);
    rev(7);
  }
  if (death >= 0) endingScene(a.time - death);
  else if (scare > a.time) blade(0, 4, 4, 0.36, 7);
  if (fx.hit > 0.072 && !cfg.safe) {
    c.fillStyle = "#fff9";
    c.fillRect(-30, -30, 68, 68);
  }
  if (a.slot >= 0 && rules.valid(a.slot, a.x, a.y)) {
    c.strokeStyle = "#fcf0ab";
    c.lineWidth = 0.042;
    for (let i = 0; i < 16; i++)
      if ((g[64 + a.slot] >> i) & 1)
        c.strokeRect(a.x + (i % 4), a.y + (i >> 2), 1, 1);
  }
  draw();
  tension();
  adapt(dt);
}
async function boot() {
  const menu = $("menu") as HTMLDialogElement;
  menu.innerHTML =
    '<h2>Slaughterhouse</h2><progress id="loader" max="2" value="0"></progress>';
  menu.showModal();
  await Promise.all(
    [init(), bootSim(scene)].map((p) =>
      p.then(() => {
        ($("loader") as HTMLProgressElement).value++;
      }),
    ),
  );
  ui(() => {
    audio();
    layout();
  }, move);
  input(move, wet);
  window.onresize = layout;
  layout();
  draw();
  document.addEventListener("click", (e) => {
    if ((e.target as Element).closest("button")) wet(1);
  });
  requestAnimationFrame(frame);
  stream(scene, renderer).catch(console.warn);
  if (import.meta.env.DEV)
    Object.assign(window, { game: { g, rules, move, a, hud } });
}
boot().catch((e) => {
  console.error(e);
  $("menu").textContent =
    "Loading failed. Please reload in a WebGL 2 and WASM SIMD capable browser.";
});
