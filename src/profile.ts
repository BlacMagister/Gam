import { cfg } from "./settings";
import { resolution } from "./grade";
import { renderer } from "./view";
let samples = 0,
  sum = 0,
  scale = 1,
  stats: { update: () => void } | undefined;
const ceiling = () =>
  Math.min(devicePixelRatio, [0.75, 1, 1.35, 2][cfg.quality]);
export function fit() {
  scale = ceiling();
  resolution(scale);
}
export function adapt(dt: number) {
  stats?.update();
  sum += dt;
  if (++samples < 90) return;
  const hz = samples / sum;
  sum = samples = 0;
  const next = Math.max(
    0.55,
    Math.min(ceiling(), scale + (hz < 50 ? -0.125 : hz > 58 ? 0.0625 : 0)),
  );
  if (next !== scale) {
    resolution(next);
    scale = next;
  }
}
if (import.meta.env.DEV && location.search.includes("profile")) {
  Promise.all([import("stats-gl"), import("tweakpane")]).then(
    ([{ default: Stats }, { Pane }]) => {
      const counter = new Stats({ trackGPU: true });
      counter.init(renderer);
      document.body.append(counter.dom);
      stats = counter;
      const pane = new Pane({ title: "Cutting floor" });
      pane.addBinding(cfg, "gore", { min: 0, max: 3, step: 1 });
      pane
        .addBinding(cfg, "quality", { min: 0, max: 3, step: 1 })
        .on("change", fit);
      pane.addBinding(cfg, "green");
    },
  );
}
