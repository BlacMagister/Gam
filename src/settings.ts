export const cfg = {
  gore: 2,
  safe: true,
  green: false,
  scare: false,
  volume: 0.45,
  music: 0.3,
  skip: false,
  quality: navigator.hardwareConcurrency < 5 ? 1 : 2,
  high: 0,
  unlocked: 0,
  adult: false,
  ...JSON.parse(localStorage.getItem("slab2") || "{}"),
} as {
  gore: number;
  safe: boolean;
  green: boolean;
  scare: boolean;
  volume: number;
  music: number;
  skip: boolean;
  quality: number;
  high: number;
  unlocked: number;
  adult: boolean;
};
export const save = () => localStorage.setItem("slab2", JSON.stringify(cfg));
export const blood = () => (cfg.green ? "#85e228" : "#cb131c");
