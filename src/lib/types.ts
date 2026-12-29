/** The language being learned. */
export type Lang = 'en' | 'ar' | 'es';

export type ItemKind = 'letter' | 'word' | 'sentence' | 'qa';

export interface Item {
  id: string;
  kind: ItemKind;
  /** English text (letter, word, sentence or answer) */
  en: string;
  /** Hebrew translation */
  he: string;
  /** Hebrew transliteration of the English */
  tr: string;
  emoji: string;
  /** letters only */
  lower?: string;
  sound?: string;
  example?: { en: string; he: string; tr: string; emoji: string };
  /** what the voice says instead of `en` (Arabic letters: the letter's name) */
  sayAs?: string;
  /** set for Arabic items (the `en` field then holds the Arabic text) */
  lang?: 'ar' | 'es';
  /** qa only: the question whose answer is `en` */
  q?: { en: string; he: string; tr: string };
}

export type GameId = 'listen' | 'match' | 'memory' | 'balloons' | 'build' | 'order' | 'qa' | 'moles' | 'yesno' | 'fishing' | 'echo' | 'feed' | 'missing' | 'reveal' | 'shadow' | 'race' | 'boxes' | 'spy' | 'frog' | 'parrot';

export type OutfitSlot = 'head' | 'face' | 'hand';

export interface Unit {
  id: string;
  stageId: string;
  title: string;
  emoji: string;
  items: Item[];
  games: GameId[];
  story?: boolean;
  /** first-steps stations for little ones: 2 choices, short games, 1 star is enough */
  easy?: boolean;
}

export interface Stage {
  id: string;
  title: string;
  emoji: string;
  color: string;
  units: Unit[];
  /** language of the stage (default English) */
  lang?: Lang;
  /** id of the stage that must be finished first (none = open from the start) */
  requires?: string;
  /** open after only this many passed stations of the required stage (default: all of them) */
  requiresCount?: number;
}

export interface WordStat {
  c: number; // correct (first try)
  w: number; // wrong (first try)
  box: number; // Leitner box 0..4
  due: number; // timestamp
}

export interface Settings {
  translit: boolean;
  sounds: boolean;
  hebrewVoice: boolean;
}

export interface Profile {
  name: string;
  avatar: string;
  createdAt: number;
  coins: number;
  stickers: string[];
  badges: string[];
  /** best stars per unit per game */
  stars: Record<string, Partial<Record<GameId, number>>>;
  learned: Record<string, boolean>;
  words: Record<string, WordStat>;
  level: number; // 1..3 adaptive difficulty
  days: string[]; // active dates YYYY-MM-DD
  daily: Record<string, boolean>; // daily lesson completed
  timeMs: number;
  timeByDay: Record<string, number>;
  gamesPlayed: number;
  /** experience points – player level is derived from it */
  xp: number;
  /** Pufu's wardrobe: owned items and what Pufu is wearing */
  outfits: string[];
  wearing: Partial<Record<OutfitSlot, string>>;
  /** which language she is learning right now (progress of each language is kept separately) */
  lang: Lang;
  settings: Settings;
}
