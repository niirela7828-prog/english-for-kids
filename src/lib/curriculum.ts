import lettersData from '../data/letters.json';
import wordsData from '../data/words.json';
import sentencesData from '../data/sentences.json';
import convData from '../data/conversation.json';
import firstData from '../data/firststeps.json';
import arData from '../data/arabic.json';
import type { Item, Lang, Stage, Unit, GameId } from './types';

/** For little ones who know no English yet: 3 picture words per station, all by ear. */
const firstStage: Stage = {
  id: 'first',
  title: 'צעדים ראשונים',
  emoji: '🐣',
  color: '#a78bfa',
  units: firstData.units.map((u) => ({
    id: `first-${u.id}`,
    stageId: 'first',
    title: u.title,
    emoji: u.emoji,
    easy: true,
    games: ['listen', 'memory', 'moles'] as GameId[],
    items: u.words.map((w): Item => ({ id: `F-${u.id}-${w.en}`, kind: 'word', ...w })),
  })),
};

const letterById = new Map(lettersData.letters.map((l) => [l.letter, l]));

const lettersStage: Stage = {
  id: 'letters',
  title: 'אותיות',
  requires: 'sentences',
  emoji: '🔤',
  color: '#f472b6',
  units: lettersData.groups.map((group, i) => ({
    id: `letters-${i + 1}`,
    stageId: 'letters',
    title: `${group[0]}–${group[group.length - 1]}`,
    emoji: letterById.get(group[0])!.emoji,
    games: ['listen', 'moles', 'balloons', 'match', 'memory'] as GameId[],
    items: group.map((L): Item => {
      const l = letterById.get(L)!;
      return {
        id: `L-${L}`,
        kind: 'letter',
        en: L,
        lower: L.toLowerCase(),
        he: `${l.word} · ${l.wordHe}`,
        tr: l.name,
        sound: l.sound,
        emoji: l.emoji,
        example: { en: l.word, he: l.wordHe, tr: l.wordTr, emoji: l.emoji },
      };
    }),
  })),
};

const wordsStage: Stage = {
  id: 'words',
  title: 'מילים ראשונות',
  requires: 'first',
  emoji: '🧸',
  color: '#60a5fa',
  units: wordsData.topics.map((t) => ({
    id: `words-${t.id}`,
    stageId: 'words',
    title: t.title,
    emoji: t.emoji,
    games: ['listen', 'moles', 'match', 'memory', 'balloons', 'build'] as GameId[],
    items: t.words.map((w): Item => ({ id: `W-${t.id}-${w.en}`, kind: 'word', ...w })),
  })),
};

const sentencesStage: Stage = {
  id: 'sentences',
  title: 'משפטים קצרים',
  requires: 'words',
  requiresCount: 3,
  emoji: '💬',
  color: '#34d399',
  units: sentencesData.units.map((u) => ({
    id: `sent-${u.id}`,
    stageId: 'sentences',
    title: u.title,
    emoji: u.emoji,
    // by ear and pictures – no reading needed ("order the sentence" comes later, in conversation)
    games: ['listen', 'moles', 'memory'] as GameId[],
    items: u.sentences.map((s, i): Item => ({ id: `S-${u.id}-${i}`, kind: 'sentence', ...s })),
  })),
};

const convStage: Stage = {
  id: 'conversation',
  title: 'שיחה וסיפורים',
  requires: 'sentences',
  emoji: '📖',
  color: '#fbbf24',
  units: [
    ...convData.qa.map((u) => ({
      id: `qa-${u.id}`,
      stageId: 'conversation',
      title: u.title,
      emoji: u.emoji,
      games: ['qa', 'listen', 'order'] as GameId[],
      items: u.items.map((s, i): Item => ({ id: `Q-${u.id}-${i}`, kind: 'qa', ...s })),
    })),
    ...convData.stories.map((u) => ({
      id: `story-${u.id}`,
      stageId: 'conversation',
      title: u.title,
      emoji: u.emoji,
      story: true,
      games: ['listen', 'order'] as GameId[],
      items: u.sentences.map((s, i): Item => ({ id: `T-${u.id}-${i}`, kind: 'sentence', ...s })),
    })),
  ],
};

// Order on the map: words and sentences first (by ear and pictures), letters come later.
export const STAGES: Stage[] = [firstStage, wordsStage, sentencesStage, convStage, lettersStage];

// ---------- Arabic: same path – first steps, words, sentences – all by ear and pictures ----------
const arItem = (prefix: string, unitId: string, kind: Item['kind']) => (w: { en: string; he: string; tr: string; emoji: string }, i: number): Item => ({
  id: `${prefix}-${unitId}-${i}`,
  kind,
  lang: 'ar',
  ...w,
});
const AR_GAMES: GameId[] = ['listen', 'moles', 'memory'];

export const AR_STAGES: Stage[] = [
  {
    id: 'ar-first',
    lang: 'ar',
    title: 'צעדים ראשונים',
    emoji: '🐣',
    color: '#a78bfa',
    units: arData.first.map((u) => ({
      id: `ar-first-${u.id}`,
      stageId: 'ar-first',
      title: u.title,
      emoji: u.emoji,
      easy: true,
      games: AR_GAMES,
      items: u.words.map(arItem('AF', u.id, 'word')),
    })),
  },
  {
    id: 'ar-words',
    lang: 'ar',
    title: 'מילים',
    emoji: '🐴',
    color: '#60a5fa',
    requires: 'ar-first',
    units: arData.words.map((u) => ({
      id: `ar-words-${u.id}`,
      stageId: 'ar-words',
      title: u.title,
      emoji: u.emoji,
      games: AR_GAMES,
      items: u.words.map(arItem('AW', u.id, 'word')),
    })),
  },
  {
    id: 'ar-sentences',
    lang: 'ar',
    title: 'משפטים',
    emoji: '💬',
    color: '#34d399',
    requires: 'ar-words',
    requiresCount: 2,
    units: arData.sentences.map((u) => ({
      id: `ar-sent-${u.id}`,
      stageId: 'ar-sentences',
      title: u.title,
      emoji: u.emoji,
      games: AR_GAMES,
      items: u.sentences.map(arItem('AS', u.id, 'sentence')),
    })),
  },
];

// Arabic conversation & stories – like in English (by ear and pictures; "order the sentence" stays English-only)
AR_STAGES.push({
  id: 'ar-conversation',
  lang: 'ar',
  title: 'שיחה וסיפורים',
  emoji: '📖',
  color: '#fbbf24',
  requires: 'ar-sentences',
  // 5 = the number of sentence stations before more were added, so nothing that was open closes again
  requiresCount: 5,
  units: [
    ...arData.qa.map((u) => ({
      id: `ar-qa-${u.id}`,
      stageId: 'ar-conversation',
      title: u.title,
      emoji: u.emoji,
      games: ['qa', 'listen', 'memory'] as GameId[],
      items: u.items.map((s, i): Item => ({ id: `AQ-${u.id}-${i}`, kind: 'qa', lang: 'ar', ...s })),
    })),
    ...arData.stories.map((u) => ({
      id: `ar-story-${u.id}`,
      stageId: 'ar-conversation',
      title: u.title,
      emoji: u.emoji,
      story: true,
      games: AR_GAMES,
      items: u.sentences.map(arItem('AT', u.id, 'sentence')),
    })),
  ],
});

// Arabic letters – at the end of the map, like in English
const arLetterById = new Map(arData.letters.map((l) => [l.letter, l]));
AR_STAGES.push({
  id: 'ar-letters',
  lang: 'ar',
  title: 'אותיות',
  emoji: '✍️',
  color: '#f472b6',
  requires: 'ar-sentences',
  // 5 = the number of sentence stations before more were added, so nothing that was open closes again
  requiresCount: 5,
  units: arData.letterGroups.map((group, i) => {
    const first = arLetterById.get(group[0])!;
    const last = arLetterById.get(group[group.length - 1])!;
    return {
      id: `ar-letters-${i + 1}`,
      stageId: 'ar-letters',
      title: `${first.tr}–${last.tr}`,
      emoji: first.emoji,
      games: AR_GAMES,
      items: group.map((L): Item => {
        const l = arLetterById.get(L)!;
        return {
          id: `AL-${i + 1}-${l.tr}`,
          kind: 'letter',
          lang: 'ar',
          en: l.letter,
          sayAs: l.name,
          he: `${l.word} · ${l.wordHe}`,
          tr: l.tr,
          sound: l.sound,
          emoji: l.emoji,
          example: { en: l.word, he: l.wordHe, tr: l.wordTr, emoji: l.emoji },
        };
      }),
    };
  }),
});

/** The map of the language she is learning. */
export const stagesFor = (lang: Lang = 'en'): Stage[] => (lang === 'ar' ? AR_STAGES : STAGES);
export const ALL_STAGES: Stage[] = [...STAGES, ...AR_STAGES];
export const unitsFor = (lang: Lang = 'en'): Unit[] => stagesFor(lang).flatMap((s) => s.units);
export const ALL_UNITS: Unit[] = ALL_STAGES.flatMap((s) => s.units);
export const ITEMS: Map<string, Item> = new Map(ALL_UNITS.flatMap((u) => u.items.map((i) => [i.id, i] as const)));
export const UNIT_OF_ITEM: Map<string, Unit> = new Map(ALL_UNITS.flatMap((u) => u.items.map((i) => [i.id, u] as const)));

export const getStage = (id: string) => ALL_STAGES.find((s) => s.id === id)!;
export const getUnit = (id: string) => ALL_UNITS.find((u) => u.id === id)!;

/** A round is "easy" (little-ones mode) when all its words come from first-steps stations. */
export const isEasyPool = (pool: Item[]) => pool.length > 0 && pool.every((it) => UNIT_OF_ITEM.get(it.id)?.easy);

export interface GameMeta {
  id: GameId;
  title: string;
  emoji: string;
  instruction: (kind: Item['kind']) => string;
}

export const GAMES: Record<GameId, GameMeta> = {
  listen: {
    id: 'listen',
    title: 'שמעי ובחרי',
    emoji: '👂',
    instruction: (k) => (k === 'letter' ? 'הקשיבי ובחרי את האות הנכונה' : 'הקשיבי ובחרי את התמונה הנכונה'),
  },
  match: {
    id: 'match',
    title: 'התאמה',
    emoji: '🔗',
    instruction: (k) => (k === 'letter' ? 'הקישי על אות ואז על התמונה שמתחילה בה' : 'הקישי על מילה ואז על התמונה שלה'),
  },
  memory: { id: 'memory', title: 'זיכרון', emoji: '🃏', instruction: () => 'הפכי שני קלפים ומצאי זוג' },
  balloons: { id: 'balloons', title: 'בלונים', emoji: '🎈', instruction: () => 'הקשיבי ופוצצי את הבלון הנכון' },
  build: { id: 'build', title: 'בני את המילה', emoji: '🧩', instruction: () => 'הקישי על האותיות לפי הסדר' },
  order: { id: 'order', title: 'סדרי את המשפט', emoji: '🚂', instruction: () => 'הקישי על המילים לפי הסדר' },
  moles: { id: 'moles', title: 'אוגרים במחבוא', emoji: '🐹', instruction: (k) => (k === 'letter' ? 'הקשיבי ותפסי את האוגר עם האות הנכונה' : 'הקשיבי ותפסי את האוגר עם התמונה הנכונה') },
  qa: { id: 'qa', title: 'עני על השאלה', emoji: '💬', instruction: () => 'הקשיבי לשאלה ובחרי את התשובה' },
};

/** Words usable in "build the word": letters only, short. */
export const buildable = (it: Item) => it.kind === 'word' && /^[a-z]{2,6}$/.test(it.en);
