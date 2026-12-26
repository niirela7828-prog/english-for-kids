/** Tiny synthesized sound effects (no audio files needed – works offline). */
let ctx: AudioContext | null = null;
let enabled = true;
export const setSoundsEnabled = (on: boolean) => {
  enabled = on;
};

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  tap: () => tone(660, 0, 0.08, 'triangle', 0.08),
  correct: () => {
    tone(784, 0, 0.15, 'triangle');
    tone(988, 0.1, 0.15, 'triangle');
    tone(1319, 0.2, 0.3, 'triangle');
  },
  // soft and friendly – never a "buzzer"
  oops: () => {
    tone(440, 0, 0.18, 'sine', 0.1);
    tone(392, 0.15, 0.25, 'sine', 0.1);
  },
  pop: () => {
    tone(900, 0, 0.06, 'square', 0.06);
    tone(1400, 0.03, 0.08, 'sine', 0.1);
  },
  coin: () => {
    tone(988, 0, 0.08, 'square', 0.07);
    tone(1319, 0.08, 0.25, 'square', 0.07);
  },
  win: () => {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.15));
  },
  flip: () => tone(520, 0, 0.07, 'triangle', 0.07),
};

/** A short silent WAV, built in code (no files). */
function silentWav(): string {
  const rate = 8000;
  const n = rate / 4; // 0.25s
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const str = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true); // 8-bit
  str(36, 'data');
  v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128); // silence
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

/**
 * Call from the first touch: browsers only start audio after a tap.
 * On iPhone/iPad the side silent switch mutes web sound. Playing an <audio> element once
 * (and, on newer Safari, the audioSession "playback" type) lets the app's sounds play anyway,
 * like a video would.
 */
export function unlockSound() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch {
    /* ignore */
  }
  try {
    const a = new Audio(silentWav());
    a.setAttribute('playsinline', '');
    a.setAttribute('x-webkit-airplay', 'deny');
    void a.play().catch(() => {});
  } catch {
    /* ignore */
  }
  ac();
}
