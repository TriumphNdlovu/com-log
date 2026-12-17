/**
 * Tiny synthesised UI sounds. Off by default; the speaker in the taskbar
 * turns them on and the choice is remembered.
 */
const KEY = "tos:sound";
let ctx: AudioContext | null = null;
let enabled = (() => {
  try {
    // Accessing localStorage throws when storage is blocked; don't take the app down with it.
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
})();

export const soundEnabled = () => enabled;
export const setSoundEnabled = (on: boolean) => {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: the choice just won't stick */
  }
};

function tone(freq: number, start: number, dur: number, type: OscillatorType = "square", gain = 0.04) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  g.gain.setValueAtTime(gain, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur + 0.02);
}

const SOUNDS = {
  click: () => tone(880, 0, 0.04),
  open: () => {
    tone(523, 0, 0.07);
    tone(784, 0.06, 0.09);
  },
  close: () => {
    tone(659, 0, 0.06);
    tone(392, 0.05, 0.09);
  },
  error: () => tone(140, 0, 0.18, "sawtooth", 0.05),
  boot: () => [262, 330, 392, 523].forEach((f, i) => tone(f, i * 0.09, 0.22, "triangle", 0.06)),
};

export type Sound = keyof typeof SOUNDS;

export function play(sound: Sound, force = false) {
  if (!enabled && !force) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    SOUNDS[sound]();
  } catch {
    /* no audio available */
  }
}
