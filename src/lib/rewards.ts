import type { OutfitSlot, Profile } from './types';
import { STAGES, getStage } from './curriculum';
import { streak } from './util';
import { stageComplete } from './progress';

export const AVATARS = ['🦄', '🐱', '🐰', '🦊', '🐼', '🐸', '🦁', '🐨', '🐯', '🐧', '🦋', '🐬'];

export interface Sticker {
  id: string;
  emoji: string;
  price: number;
}

const S = (emoji: string, price: number, i: number): Sticker => ({ id: `s${i}`, emoji, price });
export const STICKERS: Sticker[] = [
  ...['⭐', '🌈', '🍓', '🌻', '🐞', '🎀', '🍭', '🧁', '🐣', '🍉'].map((e, i) => S(e, 10, i)),
  ...['🦄', '🦋', '🐬', '🦩', '🌟', '🎠', '🪐', '🍩', '🐙', '🦚'].map((e, i) => S(e, 20, i + 10)),
  ...['👑', '🏰', '🚀', '🧚‍♀️', '🐉', '💎', '🎡', '🧜‍♀️', '🦖', '🌋'].map((e, i) => S(e, 35, i + 20)),
];

export interface Badge {
  id: string;
  emoji: string;
  title: string;
  test: (p: Profile) => boolean;
}

const maxStars = (p: Profile) => Math.max(0, ...Object.values(p.stars).flatMap((g) => Object.values(g)));
const knownCount = (p: Profile) => Object.values(p.words).filter((w) => w.c > 0).length;

export const BADGES: Badge[] = [
  { id: 'first-game', emoji: '🎮', title: 'המשחק הראשון!', test: (p) => p.gamesPlayed >= 1 },
  { id: 'three-stars', emoji: '⭐', title: 'שלושה כוכבים!', test: (p) => maxStars(p) >= 3 },
  { id: 'first-daily', emoji: '📅', title: 'שיעור יומי ראשון', test: (p) => Object.keys(p.daily).length >= 1 },
  { id: 'first-steps', emoji: '🐣', title: 'סיימתי צעדים ראשונים!', test: (p) => stageComplete(p, getStage('first')) },
  { id: 'letters', emoji: '🔤', title: 'למדתי את כל האותיות!', test: (p) => stageComplete(p, getStage('letters')) },
  { id: 'words-30', emoji: '📚', title: 'יודעת 30 מילים', test: (p) => knownCount(p) >= 30 },
  { id: 'streak-3', emoji: '🔥', title: '3 ימים ברצף', test: (p) => streak(p.days) >= 3 },
  { id: 'streak-5', emoji: '🏆', title: '5 ימים ברצף', test: (p) => streak(p.days) >= 5 },
  { id: 'words-stage', emoji: '🧸', title: 'סיימתי את המילים הראשונות', test: (p) => stageComplete(p, getStage('words')) },
  { id: 'games-25', emoji: '🎯', title: '25 משחקים', test: (p) => p.gamesPlayed >= 25 },
  { id: 'stickers-10', emoji: '🌟', title: 'אספנית מדבקות', test: (p) => p.stickers.length >= 10 },
  { id: 'sentences', emoji: '💬', title: 'מדברת במשפטים!', test: (p) => stageComplete(p, getStage('sentences')) },
  { id: 'level-5', emoji: '🚀', title: 'הגעתי לרמה 5!', test: (p) => playerLevel(p.xp).level >= 5 },
  { id: 'dress-up', emoji: '🎩', title: 'הלבשתי את פופו', test: (p) => Object.values(p.wearing).some(Boolean) },
  { id: 'all', emoji: '👑', title: 'סיימתי את כל המפה!', test: (p) => STAGES.every((s) => stageComplete(p, s)) },
];

export const newBadges = (p: Profile) => BADGES.filter((b) => !p.badges.includes(b.id) && b.test(p));

export const starsToCoins = (stars: number) => stars * 5;
export const DAILY_BONUS = 15;

/* ---------- Pufu's wardrobe ---------- */
export interface Outfit {
  id: string;
  emoji: string;
  slot: OutfitSlot;
  price: number;
}
const O = (id: string, emoji: string, slot: OutfitSlot, price: number): Outfit => ({ id, emoji, slot, price });
export const OUTFITS: Outfit[] = [
  O('o-bow', '🎀', 'head', 15),
  O('o-flower', '🌸', 'head', 15),
  O('o-cap', '🧢', 'head', 25),
  O('o-tophat', '🎩', 'head', 30),
  O('o-gradcap', '🎓', 'head', 30),
  O('o-crown', '👑', 'head', 60),
  O('o-sunglasses', '🕶️', 'face', 20),
  O('o-glasses', '👓', 'face', 20),
  O('o-mask', '🥽', 'face', 35),
  O('o-balloon', '🎈', 'hand', 15),
  O('o-lollipop', '🍭', 'hand', 15),
  O('o-wand', '🪄', 'hand', 40),
  O('o-sunflower', '🌻', 'hand', 20),
  O('o-icecream', '🍦', 'hand', 25),
];
export const outfitById = (id?: string) => OUTFITS.find((o) => o.id === id);

/* ---------- XP & player level ---------- */
/** Total XP needed to reach `level` (level 1 = 0 XP). Grows gently: 60, 150, 270, 420... */
export const xpForLevel = (level: number) => 15 * (level - 1) * (level + 2);
export function playerLevel(xp: number) {
  let lvl = 1;
  while (xp >= xpForLevel(lvl + 1)) lvl++;
  const from = xpForLevel(lvl);
  const to = xpForLevel(lvl + 1);
  return { level: lvl, progress: (xp - from) / (to - from), toNext: to - xp };
}
/** XP for one correct answer: more for first try and for combos. */
export const xpForAnswer = (firstTry: boolean, combo: number) => (firstTry ? 10 + Math.min(combo, 5) * 2 : 4);

/* ---------- Treasure chest surprises ---------- */
export type Surprise =
  | { kind: 'coins'; amount: number }
  | { kind: 'sticker'; sticker: Sticker }
  | { kind: 'outfit'; outfit: Outfit };

/** big = end of an adventure (always an item if any are left); small = after a single game (sometimes). */
export function rollSurprise(p: Profile, big: boolean, rnd = Math.random): Surprise {
  const stickers = STICKERS.filter((s) => !p.stickers.includes(s.id) && s.price <= 20);
  const outfits = OUTFITS.filter((o) => !p.outfits.includes(o.id) && o.price <= 30);
  const chance = big ? 1 : 0.25;
  if (rnd() < chance) {
    const pool: Surprise[] = [
      ...stickers.map((sticker) => ({ kind: 'sticker' as const, sticker })),
      ...outfits.map((outfit) => ({ kind: 'outfit' as const, outfit })),
    ];
    if (pool.length) return pool[Math.floor(rnd() * pool.length)];
  }
  return { kind: 'coins', amount: big ? 20 : 3 + Math.floor(rnd() * 5) };
}

export function applySurprise(p: Profile, s: Surprise): Profile {
  if (s.kind === 'coins') return { ...p, coins: p.coins + s.amount };
  if (s.kind === 'sticker') return p.stickers.includes(s.sticker.id) ? p : { ...p, stickers: [...p.stickers, s.sticker.id] };
  return p.outfits.includes(s.outfit.id) ? p : { ...p, outfits: [...p.outfits, s.outfit.id] };
}
