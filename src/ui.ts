import { $, g, state as a, reset } from "./game";
import { cfg, save } from "./settings";
import { powers, targets } from "./powers";
import { clean } from "./grade";
const icons = [
  "M4 3h16l-4 6H8zM5 10h13v7H5zM8 18v4m4-4v3m4-3v4M18 13h4V8",
  "M2 13l14-9q6-1 5 5L7 19zM6 12l4 6M3 9l7 12M10 12l8-5",
  "M2 5h13v10H2zM15 7h7v3h-7M5 18v4m5-5v5m5-6v6",
  "M9 2h6M10 2v7L3 20q-1 2 2 2h14q3 0 1-2L14 9V2M8 14h9M10 18h1",
  "M14 2L5 14h6l-1 8 9-12h-6z",
  "M3 19L17 3l5 5-3 1-1 3-3 1-1 3-3 1-1 3-3 1zM5 15l5 5",
  "M12 7v9q0 8 7 4l2-6-5 3M12 7a3 3 0 1 1 .1 0",
  "M19 4A10 10 0 1 0 19 20Q4 13 19 4z",
];
const emblem = `<svg viewBox="0 0 300 165" class="emblem" aria-hidden="true">
<g fill="#c32419">${Array.from({ length: 49 }, (_, i) => `<path transform="rotate(${i * 7.35} 150 80)" d="M146 36l4 -${12 + ((i * 13) % 29)} 4 ${12 + ((i * 13) % 29)}Z"/>`).join("")}</g>
${[1, -1]
  .map(
    (
      i,
    ) => `<g transform="translate(150 80) scale(${i} 1) rotate(-37)" stroke="#160a08" stroke-width="4">
<rect x="-117" y="-11" width="80" height="18" rx="6" fill="#a43222"/><path fill="#f3dfb8" d="M-52 -14H114L109 30Q48 42 -52 27Z"/><circle cx="95" cy="0" r="6" fill="#190b08"/><path d="M54 30l4 -21 7 22 5 -8 8 9" fill="#a71912" stroke="none"/><path d="M-105 0h4m14 0h4"/></g>`,
  )
  .join("")}
<path d="M85 72Q145 -14 215 72L187 101 180 131 175 108 161 112 157 157 149 109 131 113 124 139 119 100Z" fill="#b61610" stroke="#190908" stroke-width="5"/>
<path fill="#f8dfac" stroke="#1d0806" stroke-width="6" d="M86 75Q150 8 214 75Q150 142 86 75Z"/>
<g id="iris"><circle cx="150" cy="75" r="30" fill="#df301b" stroke="#2a0906" stroke-width="5"/><ellipse cx="150" cy="75" rx="10" ry="26" fill="#120907"/><circle cx="139" cy="63" r="6" fill="#fff1cf"/></g>
</svg>`;
const menu = $("menu") as HTMLDialogElement;
let ready = false,
  play: () => void,
  act: (n: number, i: number) => void;
export function message(text: string) {
  const el = $("notice");
  el.textContent = text;
  el.animate(
    [
      { opacity: 0, clipPath: "inset(48% 0)" },
      { opacity: 1, clipPath: "inset(0)", offset: 0.18 },
      { opacity: 1, offset: 0.65 },
      { opacity: 0 },
    ],
    { duration: 1050, fill: "forwards" },
  );
}
export function hud() {
  let n = 0;
  for (let i = 0; i < 64; i++) if (g[i]) n++;
  a.fill = n / 64;
  $("rig").style.filter = "saturate(" + (1 + g[72] * 0.005) + ")";
  cfg.high = Math.max(cfg.high, g[70]);
  save();
  $("score").textContent = String(g[70]).padStart(4, "0");
  $("best").textContent = String(cfg.high);
  $("streak").textContent = "×" + g[71];
  $("charge").textContent = " " + g[74];
  $("tier").textContent = [
    "Mild",
    "Bloody",
    "Brutal",
    "Savage",
    "Carnage",
    "Apocalypse",
  ][Math.floor(g[72] / 20)];
  ($("meter") as HTMLMeterElement).value = g[72];
  document
    .querySelectorAll<HTMLButtonElement>("#tools button")
    .forEach((b, i) => {
      b.disabled = !g[74];
      b.classList.toggle("active", i === a.armed);
    });
}
function open(html: string) {
  a.paused = true;
  menu.innerHTML = html;
  if (!menu.open) menu.showModal();
}
function resume() {
  document.body.classList.toggle("wet", !!cfg.gore);
  document.documentElement.style.setProperty(
    "--red",
    cfg.green ? "#c0e639" : "#f7372c",
  );
  cfg.adult = true;
  save();
  menu.close();
  a.paused = false;
  play();
  hud();
}
function welcome() {
  open(
    emblem +
      '<div class="warning">' +
      (cfg.adult ? "The cutting floor" : "18+ • Content warning") +
      "</div><h2>Slaughterhouse</h2><p>" +
      (cfg.adult
        ? "Drag pieces to fill rows and columns. Clear multiple lines or chain clears to earn tools."
        : "Contains graphic fictional monster gore, disturbing sounds and body horror. For adults only.") +
      '</p><button class="primary" id="enter">' +
      (cfg.adult ? "Play" : "I am 18+ · Enter") +
      '</button><button id="settings">Settings</button>',
  );
  $("enter").onclick = resume;
  $("settings").onclick = settings;
}
function settings() {
  open(
    "<h2>Settings</h2>" +
      Object.entries({
        gore: "Gore intensity",
        quality: "Quality",
        safe: "Photosensitive mode",
        scare: "Jump scares",
        green: "Alien green blood",
        skip: "Skip tool scenes",
        volume: "Effects",
        music: "Ambience",
      })
        .map(([key, title]) => {
          const val = cfg[key as keyof typeof cfg];
          const options =
            key === "gore"
              ? ["Off", "Low", "High", "Max"]
              : ["Low", "Medium", "High", "Ultra"];
          return `<label>${title}${key === "gore" || key === "quality" ? `<select id="${key}">${options.map((o, i) => `<option value="${i}" ${val === i ? "selected" : ""}>${o}</option>`).join("")}</select>` : typeof val === "boolean" ? `<input type="checkbox" id="${key}" ${val ? "checked" : ""}>` : `<input type="range" id="${key}" min="0" max="1" step=".05" value="${val}">`}</label>`;
        })
        .join("") +
      '<button id="back" class="primary">Done</button>',
  );
  menu.querySelectorAll<HTMLInputElement>("input,select").forEach(
    (el) =>
      (el.oninput = () => {
        Object.assign(cfg, {
          [el.id]: el.type === "checkbox" ? el.checked : +el.value,
        });
        if (!cfg.gore) clean();
        save();
      }),
  );
  $("back").onclick = () => (ready ? resume() : welcome());
}
export function dead() {
  open(
    emblem +
      '<div class="warning">No pieces fit</div><h2>Shift over</h2><p>Score ' +
      g[70] +
      " · Best " +
      cfg.high +
      '</p><button class="primary" id="retry">Play again</button>' +
      (g[74] ? '<button id="revive">Blood moon · 1 charge</button>' : ""),
  );
  $("retry").onclick = () => {
    reset();
    a.armed = -1;
    clean();
    resume();
  };
  if (g[74])
    $("revive").onclick = () => {
      resume();
      act(7, 0);
    };
}
export function ui(start: () => void, move: (k: number, i: number) => void) {
  play = () => {
    ready = true;
    start();
  };
  act = move;
  menu.oncancel = (e) => e.preventDefault();
  $("hud").innerHTML =
    '<div><small>Score</small><div id="score" class="number"></div></div><div><small>Best</small><div id="best"></div></div><hr><div id="streakbox"><small>Streak</small><div class="number" id="streak"></div></div><hr><div><small>Frenzy</small><meter id="meter" max="100"></meter><div id="tier"></div></div><button aria-label="Settings" id="gear">Settings</button>';
  $("rack").innerHTML =
    '<div><span class="label">Charges</span><strong id="charge"></strong></div><div id="tools">' +
    powers
      .map(
        (x, i) =>
          `<button title="${x} • ${targets[i]}" aria-label="${x}"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"><path d="${icons[i]}"/></svg>${x}</button>`,
      )
      .join("") +
    '</div><p id="hint">Drag to fill lines. Chain clears to earn charges.</p>';
  $("gear").onclick = () => {
    if (!a.busy && !a.paused) settings();
  };
  document.querySelectorAll<HTMLButtonElement>("#tools button").forEach(
    (b, i) =>
      (b.onclick = () => {
        if (a.busy || a.paused) return;
        if (i === 4 || i === 7) {
          act(i, 0);
          return;
        }
        a.armed = a.armed === i ? -1 : i;
        hud();
        if (a.armed >= 0) message("Pick " + targets[i]);
      }),
  );
  window.addEventListener("pointermove", (e) =>
    $("iris")?.setAttribute(
      "transform",
      `translate(${(12 * e.clientX) / innerWidth - 6} ${(10 * e.clientY) / innerHeight - 5})`,
    ),
  );
  hud();
  welcome();
}
