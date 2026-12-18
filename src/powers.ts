import { blade, c, spray } from "./cut";
import { fx } from "./grade";
import { cfg, blood } from "./settings";
import { state } from "./game";
export const powers = [
  "Meat grinder",
  "Chainsaw",
  "Cleaver rain",
  "Acid vat",
  "Defibrillator",
  "Bone saw",
  "Hook rip",
  "Blood moon",
];
export const targets = [
  "column",
  "row",
  "3 × 3",
  "radius 2",
  "undo",
  "diagonal",
  "piece",
  "all",
];
export function cinema(k: number, t: number, id: number) {
  const x = (id % 8) + 0.5,
    y = (id >> 3) + 0.5,
    w = Math.max(0, Math.sin(Math.PI * t)),
    u = Math.max(0, Math.min(1, (t - 0.27) / 0.55)),
    h = u * 8;
  if (!cfg.safe) {
    fx.zoom = 0.075 * w;
    fx.roll = 0.035 * Math.sin(t * 6.28);
  }
  c.save();
  c.globalAlpha = Math.min(1, w * 4);
  c.fillStyle = cfg.gore ? blood() : "#bb9246";
  c.strokeStyle = "#fff1c1";
  c.lineWidth = 0.04;
  switch (k) {
    case 0:
      c.fillRect(x - 0.2, h, 0.4, 2 * w);
      c.fillStyle = "#493735";
      c.fillRect(x - 0.86, h - 0.8, 1.72, 0.9);
      for (let j = -1; j <= 1; j += 2)
        blade(2, x + 0.37 * j, h - 0.2, j * state.time * 9, 0.47);
      if (t > 0.28) spray(x, h + 0.55, 1, 1.5, 0.16);
      break;
    case 1:
    case 5:
      blade(
        k === 1 ? 3 : 5,
        h,
        k === 1 ? y : y + h - x,
        k === 1 ? 0 : 0.785,
        1.46,
      );
      c.fillStyle = "#ffe98a";
      for (let j = 0; j < 26; j++)
        c.fillRect(
          h - Math.random(),
          (k === 1 ? y : y + h - x) + Math.random() * 0.5,
          0.025,
          0.08,
        );
      break;
    case 2:
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++)
          blade(
            0,
            x + i,
            y + j - 11 * Math.max(0, 1 - t * 2.1 + 0.08 * j),
            -0.25,
            0.67,
          );
      break;
    case 3:
      fx.acid = w;
      c.fillStyle = "#91f535aa";
      c.fillRect(x - 0.3, -4, 0.6, y + 4);
      for (let j = 0; j < 40; j++) {
        c.beginPath();
        c.arc(
          x + Math.sin(j * 3) * w * 1.85,
          y + Math.cos(j * 4) * w * 1.7 - t,
          0.04 + w * (j % 7) * 0.06,
          0,
          7,
        );
        c.fill();
        c.stroke();
      }
      break;
    case 4:
      c.strokeStyle = "#7daaff";
      c.lineWidth = 0.1;
      c.beginPath();
      c.moveTo(1, 4);
      for (let j = 0; j < 32; j++)
        c.lineTo(1 + j * 0.19, 4 + Math.sin(j * 4 + t * 31) * w * 0.6);
      c.stroke();
      for (let j = -1; j <= 1; j += 2) {
        c.fillStyle = "#ded1b9";
        c.fillRect(3.5 + j * (6 - 4 * w), 3, 1, 2);
        c.fillStyle = "#482024";
        c.fillRect(3.8 + j * (6 - 4 * w), 3.25, 0.4, 1.5);
      }
      break;
    case 6:
      c.fillRect(x - 0.09, y - u * 10, 0.18, u * 10);
      blade(6, x, y - 12 * Math.max(0, 1 - 4 * t) - u * 10, 0, 1.4);
      break;
    case 7:
      c.globalAlpha = w * 0.52;
      c.fillRect(-30, -30, 68, 68);
      c.beginPath();
      c.arc(4, 4, 4 * w, 0, 7);
      c.fill();
      for (let j = 0; j < 6; j++) {
        c.beginPath();
        c.arc(4, 4, (u * 10 + j) % 6, 0, 7);
        c.stroke();
      }
  }
  c.restore();
}
