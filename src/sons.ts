// Sons générés (Web Audio), aucun fichier. Coupables dans les réglages.
import { prefs } from "./memoire";

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (!prefs().sons) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch { return null; }
}

function note(freq: number, debut: number, duree: number, type: OscillatorType = "sine", volume = 0.2): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + debut;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + duree + 0.05);
}

/** Bruit de déclencheur : deux clics secs. */
export function declic(): void {
  const a = audio();
  if (!a) return;
  for (const debut of [0, 0.07]) {
    const n = a.createBuffer(1, a.sampleRate * 0.03, a.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const s = a.createBufferSource();
    const g = a.createGain();
    g.gain.value = 0.35;
    s.buffer = n;
    s.connect(g).connect(a.destination);
    s.start(a.currentTime + debut);
  }
}
export const juste = () => { note(660, 0, 0.12); note(990, 0.1, 0.2); };
export const faux = () => { note(220, 0, 0.25, "triangle"); note(165, 0.15, 0.35, "triangle"); };
export const bip = () => note(880, 0, 0.08, "square", 0.08);
/** Gong de fin d'anecdote. */
export const gong = () => { note(196, 0, 1.6, "sine", 0.35); note(392, 0, 1.2, "sine", 0.12); note(587, 0.02, 0.9, "sine", 0.06); };
export const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.25, "triangle", 0.15));
