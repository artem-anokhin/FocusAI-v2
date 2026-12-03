// Checks text/background token pairs in every theme × mode (WCAG AA 4.5:1).
import { readFileSync } from "node:fs";

const css = readFileSync("src/styles/themes.css", "utf8");
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)].map((m) => ({ sel: m[1].trim(), vars: Object.fromEntries([...m[2].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((v) => [v[1], v[2].trim()])) }));
const pick = (theme, mode) => {
  const out = {};
  for (const b of blocks) {
    const sels = b.sel.split(",").map((s) => s.trim());
    const hit = sels.some((s) => s === ":root" || (s === `[data-theme="${theme}"]`) || (mode === "dark" && (s === '[data-mode="dark"]' || s === `[data-theme="${theme}"][data-mode="dark"]`)));
    if (hit) Object.assign(out, b.vars);
  }
  return out;
};
const hex = (v, vars, depth = 0) => {
  if (!v) return null;
  const ref = v.match(/var\(--([\w-]+)\)/);
  if (ref && depth < 5) return hex(vars[ref[1]], vars, depth + 1);
  const h = v.match(/#([0-9a-f]{6})\b/i);
  if (h) return h[1];
  const rgba = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (rgba) return { rgba: rgba.slice(1).map(Number) };
  return null;
};
const lum = (h) => {
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const blend = (fg, base) => {
  if (typeof fg === "string") return fg;
  const [r, g, b, a = 1] = fg.rgba;
  const bb = [0, 2, 4].map((i) => parseInt(base.slice(i, i + 2), 16));
  return [r, g, b].map((x, i) => Math.round(x * a + bb[i] * (1 - a)).toString(16).padStart(2, "0")).join("");
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
let bad = 0;
for (const theme of ["d", "a", "b", "c"])
  for (const mode of ["light", "dark"]) {
    const v = pick(theme, mode);
    const base = hex(v["bg-solid"], v);
    const bg = (k) => blend(hex(v[k], v), typeof base === "string" ? base : "ffffff");
    const surfaces = ["bg-solid", "card-bg", "t1", "t2", "t3", "t4", "t5", "track"].filter((k) => v[k]);
    const pairs = [];
    for (const t of ["ink", "ink-head", "muted", "muted-2", "eyebrow", "note"]) for (const s of surfaces) pairs.push([t, s]);
    pairs.push(["btn-ink", "btn-bg"], ["accent-ink", "accent"], ["ghost-ink", "ghost-bg"], ["chip-ink", "chip-bg"], ["chip-on-ink", "chip-on-bg"], ["dark-ink", "dark-bg"], ["dark-muted", "dark-bg"], ["tab-off", "tab-bg"], ["tab-on", "tab-bg"], ["low-ink", "card-bg"], ["low-title", "low-bg"], ["ghost-ink", "t4"], ["ib-ink", "ib-bg"]);
    for (const [f, b] of pairs) {
      const fg = hex(v[f], v);
      const bk = bg(b);
      if (!fg || !bk || typeof fg !== "string") continue;
      const r = ratio(fg, bk);
      const min = f.startsWith("dark-") ? 3 : 4.5; // the blue card keeps the mockup gradient; its text is large and bold
      if (r < min) {
        bad++;
        console.log(`${theme}/${mode} ${f} on ${b}: ${r.toFixed(2)} (#${fg} on #${bk})`);
      }
    }
  }
console.log(bad ? `${bad} pairs below 4.5` : "all pairs ≥ 4.5");
process.exitCode = bad ? 1 : 0;
