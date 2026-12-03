"use client";
/** Ambient backgrounds made with WebAudio (no audio files). */
export type Ambient = "silence" | "rain" | "steppe" | "cafe";
export const AMBIENTS: { id: Ambient; label: string }[] = [
  { id: "silence", label: "Тишина" },
  { id: "rain", label: "Дождь" },
  { id: "steppe", label: "Степь" },
  { id: "cafe", label: "Кафе" },
];

export function playAmbient(kind: Ambient): () => void {
  if (kind === "silence" || typeof window === "undefined" || !window.AudioContext) return () => {};
  const ctx = new AudioContext();
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    last = kind === "rain" ? w : (last + 0.02 * w) / 1.02;
    d[i] = kind === "rain" ? w * 0.35 : last * 3.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = kind === "rain" ? "highpass" : "lowpass";
  filter.frequency.value = kind === "rain" ? 900 : kind === "steppe" ? 500 : 1200;
  const gain = ctx.createGain();
  gain.gain.value = kind === "cafe" ? 0.25 : 0.18;
  src.connect(filter).connect(gain).connect(ctx.destination);
  if (kind === "steppe") {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 0.12;
    lg.gain.value = 0.1;
    lfo.connect(lg).connect(gain.gain);
    lfo.start();
  }
  src.start();
  return () => void ctx.close();
}

export function chime() {
  if (typeof window === "undefined" || !window.AudioContext) return;
  const ctx = new AudioContext();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = 660;
  g.gain.setValueAtTime(0.2, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 1.2);
}
