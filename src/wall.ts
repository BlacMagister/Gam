import { $, g, state as a, pos as p } from "./game";
import { cfg, blood } from "./settings";
import { c } from "./cut";
const wall = $("wall") as HTMLCanvasElement;
const draw = wall.getContext("2d")!;
const slab = document.createElement("canvas");
slab.width = slab.height = 960;
export function backdrop() {
  const d = slab.getContext("2d")!;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const l = x * 120,
        t = y * 120;
      const grad = d.createLinearGradient(l, t, l + 20, t + 120);
      grad.addColorStop(0, "#140d0e");
      grad.addColorStop(0.97, (x + y) % 2 ? "#392322" : "#332021");
      grad.addColorStop(1, "#57302b");
      d.fillStyle = grad;
      d.fillRect(l, t, 120, 120);
      d.strokeStyle = "#915243";
      d.lineWidth = 2;
      d.strokeRect(l, t, 120, 120);
      d.fillStyle = "#cb8261";
      d.fillRect(l - 3, t - 3, 6, 6);
      for (let i = 0; i < 3; i++) {
        d.fillStyle = "#ac785468";
        d.fillRect(l - 5, t + 22 + i * 36, 11, 2);
        d.fillRect(l + 22 + i * 36, t - 5, 2, 11);
      }
    }
  for (let i = 0; i < 34000; i++) {
    d.fillStyle = Math.random() > 0.35 ? "#0002" : "#ffcfa319";
    d.fillRect(
      Math.random() * 960,
      Math.random() * 960,
      i % 135 === 0 ? 30 : 3,
      2,
    );
  }
  $("slab").style.backgroundImage = "url(" + slab.toDataURL() + ")";
  wall.width = innerWidth;
  wall.height = innerHeight;
  const w = wall.width,
    h = wall.height;
  const grad = draw.createRadialGradient(
    w / 2,
    h * 0.4,
    0,
    w / 2,
    h * 0.5,
    w * 0.72,
  );
  grad.addColorStop(0, "#721a12");
  grad.addColorStop(0.65, "#3b0c0b");
  grad.addColorStop(1, "#080407");
  draw.fillStyle = grad;
  draw.fillRect(0, 0, w, h);
  for (let side = 0; side < 2; side++) {
    draw.save();
    if (side) {
      draw.translate(w, 0);
      draw.scale(-1, 1);
    }
    for (let j = 0; j < 23; j++) {
      draw.strokeStyle = j % 2 ? "#180707aa" : "#9d2a1d38";
      draw.lineWidth = Math.random() * 13;
      draw.beginPath();
      draw.moveTo(j * w * 0.012, 0);
      draw.bezierCurveTo(0, h * 0.53, w * 0.31, h * 0.78, 0, h * 0.96);
      draw.stroke();
    }
    for (let j = 0; j < 4; j++) {
      const x = w * (0.018 + j * 0.065),
        y = h * (0.16 + ((j * 7 + side * 3) % 6) * 0.09);
      draw.strokeStyle = "#100608";
      draw.lineWidth = 5;
      for (let i = 0; i < y; i += 13) {
        draw.beginPath();
        draw.ellipse(x, i, i % 2 ? 3 : 5, 9, 0, 0, 7);
        draw.stroke();
      }
      draw.beginPath();
      draw.moveTo(x, y);
      draw.bezierCurveTo(x, y + 68, x + 52, y + 48, x + 32, y + 14);
      draw.stroke();
      if (j % 2 === 0 && cfg.gore) {
        draw.fillStyle = "#190607";
        draw.beginPath();
        draw.ellipse(x + 14, y + 125, 34, 103, 0.16, 0, 7);
        draw.fill();
        draw.strokeStyle = "#651512";
        for (let k = 0; k < 9; k++) {
          draw.beginPath();
          draw.arc(x + 6, y + 43 + k * 14, 27, 0, 1.83);
          draw.stroke();
        }
      }
    }
    draw.restore();
  }
  for (let i = 0; i < 1300; i++) {
    draw.fillStyle = "#10050766";
    draw.beginPath();
    draw.arc(
      Math.random() * w,
      Math.random() * h,
      Math.random() ** 5 * 9,
      0,
      7,
    );
    draw.fill();
  }
}
export function atmosphere() {
  const t = a.time;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, innerWidth, innerHeight);
  if (a.fill > 0.56 || g[72] > 20) {
    const r = c.createRadialGradient(
      innerWidth / 2,
      innerHeight / 2,
      0,
      innerWidth / 2,
      innerHeight / 2,
      innerWidth * 0.66,
    );
    r.addColorStop(0.42, "transparent");
    r.addColorStop(1, "#ea0908");
    c.globalAlpha =
      (a.fill * 0.38 + g[72] * 0.003) *
      (cfg.safe ? 0.77 : 0.8 + 0.18 * Math.sin(t * 5));
    c.fillStyle = r;
    c.fillRect(0, 0, innerWidth, innerHeight);
    c.globalAlpha = 1;
  }
  c.setTransform(p.u, 0, 0, p.u, p.left, p.top);
  if (!cfg.gore) return;
  for (let j = 0; j < 34; j++) {
    const x = (j * 4.17) % 8,
      y = (j + t * 0.34) % 1;
    c.fillStyle = blood();
    c.fillRect(x, 8, 0.024, y * 0.19);
    c.beginPath();
    c.arc(x, 8 + y * 0.19, 0.029, 0, 7);
    c.fill();
    if (j % 3 === 0) {
      c.fillStyle = "#080404";
      c.beginPath();
      c.ellipse(
        (j % 2 ? 8.35 : -0.35) + 0.19 * Math.sin(t * 4 + j),
        4 + 3.8 * Math.cos(t * 0.44 + j),
        0.045,
        0.027,
        t,
        0,
        7,
      );
      c.fill();
    }
  }
  if (g[72] === 100)
    for (let i = 0; i < 12; i++) {
      const x = i % 2 ? -1 : 9,
        y = i * 0.75;
      c.fillStyle = "#130408";
      c.beginPath();
      c.ellipse(x, y, 0.73, 0.45, 0.2, 0, 7);
      c.fill();
      c.fillStyle = "#e89b55";
      c.beginPath();
      c.ellipse(x, y, 0.44, 0.19 * Math.abs(Math.sin(t + i)), 0, 0, 7);
      c.fill();
      c.fillStyle = "black";
      c.beginPath();
      c.arc(x + 0.12 * Math.sin(t), y, 0.13, 0, 7);
      c.fill();
    }
}
// Crawl to the last impact, then retreat to the nearest table edge.
const vermin = new Float32Array([-1, 7, 9, 7, -1, 4, 9, 4]);
let foodX = 0,
  foodY = 0,
  feedUntil = -1;
export function bait(x: number, y: number) {
  foodX = x;
  foodY = y;
  feedUntil = a.time + 1.15;
}
export function life(dt: number) {
  if (!cfg.gore) return;
  const t = a.time;
  for (let i = 0; i < 64; i++)
    if (g[i]) {
      const x = (i % 8) + 0.5,
        y = (i >> 3) + 0.5,
        k = g[i];
      if (k === 7 || k === 6 || g[72] > 79) {
        c.strokeStyle = k === 6 ? "#f44f58" : "#210714";
        c.lineWidth = 0.05;
        for (let j = -1; j <= 1; j += 2) {
          c.beginPath();
          c.moveTo(x + 0.28 * j, y + 0.23);
          c.quadraticCurveTo(
            x + 0.7 * j,
            y + 0.27 * Math.sin(t * 3 + i),
            x + 0.58 * j,
            y + 0.37 * Math.cos(t * 3 + i),
          );
          c.stroke();
        }
      }
      const z = (i * 0.381 + t * 0.42) % 1;
      c.fillStyle = blood();
      c.fillRect(x + 0.25, y + 0.31, 0.023, z * 0.32);
      c.beginPath();
      c.ellipse(x + 0.25, y + 0.31 + z * 0.32, 0.036, 0.055, 0, 0, 7);
      c.fill();
    }
  if (!cfg.quality) return;
  for (let i = 0; i < 8; i += 2) {
    const x = vermin[i],
      y = vermin[i + 1],
      home = i % 4 ? 8.44 : -0.44;
    const chase = t < feedUntil && Math.abs(foodX - home) < 4 && foodY > 5;
    const dx = (chase ? foodX : home) - x,
      dy = (chase ? foodY : 7.6 - 0.22 * i + 0.28 * Math.sin(t + i)) - y;
    const d = Math.hypot(dx, dy),
      s = Math.min(1, (dt * 3) / (d + 0.01));
    vermin[i] += s * dx;
    vermin[i + 1] += s * dy;
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(dy, dx));
    c.strokeStyle = "#903634";
    c.lineWidth = 0.032;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-0.28, 0.13 * Math.sin(t * 7), -0.52, 0);
    c.stroke();
    c.fillStyle = "#1a100d";
    c.beginPath();
    c.ellipse(0, 0, 0.215, 0.108, 0, 0, 7);
    c.fill();
    c.fillStyle = "#5d382a";
    c.beginPath();
    c.arc(0.09, -0.079, 0.049, 0, 7);
    c.fill();
    c.fillStyle = "#f5402e";
    c.fillRect(0.14, -0.04, 0.036, 0.033);
    c.restore();
  }
}
