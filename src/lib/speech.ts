import type { Lang } from './types';
/**
 * Text-to-speech helpers on top of the Web Speech API.
 * Picks the best English voice on the device (with fallbacks) and a Hebrew voice if one exists.
 */
type Listener = () => void;

const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
let voices: SpeechSynthesisVoice[] = [];
let enVoice: SpeechSynthesisVoice | null = null;
let heVoice: SpeechSynthesisVoice | null = null;
let arVoice: SpeechSynthesisVoice | null = null;
let esVoice: SpeechSynthesisVoice | null = null;
const listeners = new Set<Listener>();

export const EN_RATE = 0.8;
export const SLOW_RATE = 0.5;

function scoreEnglish(v: SpeechSynthesisVoice): number {
  const lang = v.lang.replace('_', '-').toLowerCase();
  if (!lang.startsWith('en')) return -1;
  const name = v.name.toLowerCase();
  let s = 0;
  if (lang === 'en-us') s += 40;
  else if (lang === 'en-gb') s += 30;
  else s += 15;
  // Higher quality voices on common platforms
  if (/natural|neural|premium|enhanced|online/.test(name)) s += 25;
  if (/google/.test(name)) s += 20;
  if (/samantha|ava|allison|susan|zira|aria|jenny|serena|karen|moira|tessa/.test(name)) s += 15;
  // Avoid novelty / robotic voices
  if (/bad news|bells|boing|bubbles|cellos|whisper|zarvox|trinoids|organ|hysterical|albert|jester|superstar|wobble|grandpa|grandma|eloquence|espeak/.test(name)) s -= 60;
  if (v.localService) s += 5; // works offline
  return s;
}

function pickVoices() {
  if (!synth) return;
  voices = synth.getVoices();
  const en = voices.map((v) => [v, scoreEnglish(v)] as const).filter(([, s]) => s >= 0).sort((a, b) => b[1] - a[1]);
  enVoice = en[0]?.[0] ?? null;
  heVoice =
    voices.find((v) => /^(he|iw)([-_]|$)/i.test(v.lang) && v.localService) ??
    voices.find((v) => /^(he|iw)([-_]|$)/i.test(v.lang)) ??
    null;
  const ar = voices.filter((v) => /^ar([-_]|$)/i.test(v.lang));
  arVoice =
    ar.find((v) => /google/i.test(v.name)) ?? ar.find((v) => v.localService) ?? ar[0] ?? null;
  const es = voices.filter((v) => /^es([-_]|$)/i.test(v.lang));
  const esScore = (v: SpeechSynthesisVoice) =>
    (/^es[-_]es$/i.test(v.lang) ? 4 : /^es[-_](mx|us|419)$/i.test(v.lang) ? 3 : 1) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
  esVoice = es.sort((a, b) => esScore(b) - esScore(a))[0] ?? null;
  listeners.forEach((l) => l());
}

if (synth) {
  pickVoices();
  synth.addEventListener?.('voiceschanged', pickVoices);
  // Some browsers load voices lazily and never fire the event
  setTimeout(pickVoices, 500);
  setTimeout(pickVoices, 2000);
}

export const speechSupported = () => !!synth;
export const hasHebrewVoice = () => !!heVoice;
export const englishVoiceName = () => enVoice?.name ?? null;
export const hebrewVoiceName = () => heVoice?.name ?? null;
export const hasArabicVoice = () => !!arVoice;
export const hasSpanishVoice = () => !!esVoice;
export const spanishVoiceName = () => esVoice?.name ?? null;
export const arabicVoiceName = () => arVoice?.name ?? null;

export function onVoicesChanged(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

interface SpeakOpts {
  rate?: number;
  /** queue after current speech instead of interrupting */
  queue?: boolean;
  onEnd?: () => void;
}

interface Job {
  text: string;
  lang: string;
  voice: SpeechSynthesisVoice | null;
  rate: number;
  onEnd?: () => void;
}

/*
 * Our own speech queue instead of the browser's.
 * Device speech engines (Chrome on Android, Safari on iPad) sometimes never report that a line
 * finished, and then everything queued after it stays silent. So:
 *  - lines are spoken one at a time, the next starts when the previous ends,
 *  - a watchdog moves on if the end never arrives,
 *  - the current utterance is kept referenced (Chrome drops events of garbage-collected utterances),
 *  - after cancel() we wait a moment before speaking (some engines drop a line spoken right after cancel).
 */
let queue: Job[] = [];
let current: SpeechSynthesisUtterance | null = null;

/*
 * "Blocked" detection: if lines are sent but never start (iPhone before a real tap unlocked speech,
 * or a stuck engine), the app shows a big "tap to hear" button. Tapping it speaks inside the tap,
 * which is what the browser needs.
 */
let started = false; // some line has really started playing
let silentInARow = 0;
let blocked = false;
let lastJob: Job | null = null;
let unplayed: Job[] = []; // the last lines that never came out (e.g. "כלב" + "dog")
const blockedListeners = new Set<(b: boolean) => void>();
const setBlocked = (b: boolean) => {
  if (blocked === b) return;
  blocked = b;
  blockedListeners.forEach((l) => l(b));
};
export const speechStarted = () => started;
export const isSpeechBlocked = () => blocked;
export function onSpeechBlocked(l: (b: boolean) => void) {
  blockedListeners.add(l);
  return () => {
    blockedListeners.delete(l);
  };
}
/** From a tap on the "tap to hear" button: unlock and say the last line again, inside the tap. */
export function retrySpeechInTap() {
  if (!synth) return;
  setBlocked(false);
  silentInARow = 0;
  queue = [];
  gen++;
  clearTimeout(watchdog);
  current = null;
  try {
    synth.cancel();
    synth.resume();
  } catch {
    /* ignore */
  }
  const again = unplayed.length ? unplayed.slice(-2) : lastJob ? [lastJob] : [];
  unplayed = [];
  if (!again.length) return unlockSpeech();
  queue = again.map((j) => ({ ...j, onEnd: undefined }));
  playNext(); // synchronous: still inside the tap
}
let gen = 0;
let watchdog: number | undefined;

function playNext() {
  if (!synth) return;
  clearTimeout(watchdog);
  const job = queue.shift();
  if (!job) {
    current = null;
    return;
  }
  const my = ++gen;
  let done = false;
  let began = false;
  lastJob = job;
  const finish = (afterCancel = false) => {
    if (done || my !== gen) return;
    done = true;
    clearTimeout(watchdog);
    current = null;
    job.onEnd?.();
    // some engines drop a line spoken right after cancel(): give them a moment
    if (afterCancel) window.setTimeout(() => !current && playNext(), 80);
    else playNext();
  };
  const u = new SpeechSynthesisUtterance(job.text);
  u.lang = job.voice?.lang ?? job.lang;
  if (job.voice) u.voice = job.voice;
  u.rate = job.rate;
  u.pitch = 1.05;
  u.onstart = () => {
    began = true;
    started = true;
    silentInARow = 0;
    unplayed = [];
    setBlocked(false);
  };
  u.onend = () => finish();
  u.onerror = () => finish();
  current = u;
  try {
    synth.resume(); // Chrome sometimes stays paused
    synth.speak(u);
  } catch {
    finish();
    return;
  }
  // a little longer than the line can take (~12 characters a second); if the engine never reports the end, move on
  const ms = 1500 + (job.text.length * 90) / Math.max(job.rate, 0.3);
  watchdog = window.setTimeout(() => {
    if (done || my !== gen) return;
    // two lines in a row that never started: the device isn't letting us speak
    if (!began) {
      unplayed = [...unplayed, job].slice(-3);
      if (++silentInARow >= 2) setBlocked(true);
    }
    synth.cancel();
    finish(true);
  }, ms);
}

function say(text: string, lang: string, voice: SpeechSynthesisVoice | null, opts: SpeakOpts) {
  const job: Job = { text, lang, voice, rate: opts.rate ?? 1, onEnd: opts.onEnd };
  if (!synth) {
    job.onEnd?.();
    return;
  }
  if (opts.queue && (current || queue.length)) {
    queue.push(job);
    return;
  }
  // interrupt: drop what is playing or waiting
  const dropped = queue;
  queue = [job];
  const wasBusy = !!current || synth.speaking || synth.pending;
  gen++;
  clearTimeout(watchdog);
  current = null;
  dropped.forEach((j) => j.onEnd?.());
  if (wasBusy) {
    synth.cancel();
    window.setTimeout(() => {
      if (!current && queue[0] === job) playNext();
    }, 80);
  } else {
    playNext();
  }
}

/** Call from the first touch: iPad/iPhone only allow speech after it starts inside a tap. */
export function unlockSpeech() {
  if (!synth || current) return; // never cut into a line that is playing
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  } catch {
    /* ignore */
  }
}

// Coming back to the app: some engines are stuck after being in the background – reset.
if (synth && typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    queue = [];
    gen++;
    clearTimeout(watchdog);
    current = null;
    synth.cancel();
  });
}

/** The language being learned – `speakEn` speaks it (English, or Arabic when she learns Arabic). */
let target: Lang = 'en';
export const setTargetLang = (l: Lang) => {
  target = l;
};
/** Which voice reads this text: Arabic script → Arabic; otherwise the Latin-letter language she is learning. */
export const contentLang = (text: string): Lang => (/[\u0600-\u06FF]/.test(text) ? 'ar' : target === 'es' ? 'es' : 'en');

/** Speaks learning content in the language being learned (`lang` overrides). Slow = turtle button. */
export function speakEn(text: string, opts: SpeakOpts & { slow?: boolean; lang?: Lang } = {}) {
  const rate = opts.rate ?? (opts.slow ? SLOW_RATE : EN_RATE);
  const lang = opts.lang ?? target;
  if (lang === 'ar') say(text, 'ar-SA', arVoice, { ...opts, rate });
  else if (lang === 'es') say(text, 'es-ES', esVoice, { ...opts, rate });
  else say(text, 'en-US', enVoice, { ...opts, rate });
}

let hebrewEnabled = true;
export const setHebrewEnabled = (on: boolean) => {
  hebrewEnabled = on;
};

/** Speaks Hebrew only when a Hebrew voice exists (otherwise silently skipped). */
export function speakHe(text: string, opts: SpeakOpts = {}) {
  if (!heVoice || !hebrewEnabled) {
    opts.onEnd?.();
    return;
  }
  say(text, 'he-IL', heVoice, { ...opts, rate: opts.rate ?? 0.95 });
}

export function stopSpeech() {
  queue = [];
  gen++;
  clearTimeout(watchdog);
  current = null;
  synth?.cancel();
}
