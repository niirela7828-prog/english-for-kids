import lettersData from '../data/letters.json';
import wordsData from '../data/words.json';
import sentencesData from '../data/sentences.json';
import convData from '../data/conversation.json';
import firstData from '../data/firststeps.json';
import arData from '../data/arabic.json';
import esData from '../data/spanish.json';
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
    games: ['listen', 'memory', 'moles', 'yesno', 'fishing', 'feed', 'reveal', 'shadow', 'race', 'boxes', 'spy', 'frog', 'parrot'] as GameId[],
    items: u.words.map((w): Item => ({ id: `F-${u.id}-${w.en}`, kind: 'word', ...w })),
  })),
};

const letterById = new Map(lettersData.letters.map((l) => [l.letter, l]));

const lettersStage: Stage = {
  id: 'letters',
  title: 'אותיות',
  requires: 'sentences',
  requiresCount: 11,
  emoji: '🔤',
  color: '#f472b6',
  units: lettersData.groups.map((group, i) => ({
    id: `letters-${i + 1}`,
    stageId: 'letters',
    title: `${group[0]}–${group[group.length - 1]}`,
    emoji: letterById.get(group[0])!.emoji,
    games: ['listen', 'moles', 'balloons', 'match', 'memory', 'fishing', 'yesno', 'echo', 'feed', 'reveal', 'race', 'boxes', 'spy', 'frog', 'parrot'] as GameId[],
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
    games: ['listen', 'moles', 'match', 'memory', 'balloons', 'build', 'yesno', 'fishing', 'echo', 'feed', 'missing', 'reveal', 'shadow', 'race', 'boxes', 'spy', 'frog', 'parrot'] as GameId[],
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
    games: ['listen', 'moles', 'memory', 'yesno', 'fishing', 'missing', 'reveal', 'shadow', 'race', 'spy', 'frog', 'parrot'] as GameId[],
    items: u.sentences.map((s, i): Item => ({ id: `S-${u.id}-${i}`, kind: 'sentence', ...s })),
  })),
};

const convStage: Stage = {
  id: 'conversation',
  title: 'שיחה וסיפורים',
  requires: 'sentences',
  // 11 = the number of sentence stations before more were added, so nothing that was open closes again
  requiresCount: 11,
  emoji: '📖',
  color: '#fbbf24',
  units: [
    ...convData.qa.map((u) => ({
      id: `qa-${u.id}`,
      stageId: 'conversation',
      title: u.title,
      emoji: u.emoji,
      games: ['qa', 'listen', 'order', 'yesno', 'reveal', 'race', 'parrot'] as GameId[],
      items: u.items.map((s, i): Item => ({ id: `Q-${u.id}-${i}`, kind: 'qa', ...s })),
    })),
    ...convData.stories.map((u) => ({
      id: `story-${u.id}`,
      stageId: 'conversation',
      title: u.title,
      emoji: u.emoji,
      story: true,
      games: ['listen', 'order', 'yesno', 'fishing', 'reveal', 'race', 'parrot'] as GameId[],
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
const AR_GAMES: GameId[] = ['listen', 'moles', 'memory', 'yesno', 'fishing', 'reveal', 'race', 'parrot'];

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
      games: [...AR_GAMES, 'feed', 'shadow', 'boxes', 'spy', 'frog'],
      items: u.words.map(arItem('AF', u.id, 'word')),
    })),
  },
  {
    id: 'ar-words',
    lang: 'ar',
    title: 'מילים ראשונות',
    emoji: '🧸',
    color: '#60a5fa',
    requires: 'ar-first',
    units: arData.words.map((u) => ({
      id: `ar-words-${u.id}`,
      stageId: 'ar-words',
      title: u.title,
      emoji: u.emoji,
      games: [...AR_GAMES, 'echo', 'feed', 'missing', 'shadow', 'boxes', 'spy', 'frog'],
      items: u.words.map(arItem('AW', u.id, 'word')),
    })),
  },
  {
    id: 'ar-sentences',
    lang: 'ar',
    title: 'משפטים קצרים',
    emoji: '💬',
    color: '#34d399',
    requires: 'ar-words',
    requiresCount: 2,
    units: arData.sentences.map((u) => ({
      id: `ar-sent-${u.id}`,
      stageId: 'ar-sentences',
      title: u.title,
      emoji: u.emoji,
      games: [...AR_GAMES, 'missing', 'shadow', 'spy', 'frog'],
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
      games: ['qa', 'listen', 'memory', 'yesno', 'reveal', 'race', 'parrot'] as GameId[],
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
  emoji: '🔤',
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
      games: [...AR_GAMES, 'echo', 'feed', 'boxes', 'spy', 'frog'],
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

// ---------- Spanish: the same path and games as English (Latin letters, so the reading games work too) ----------
const esItem = (prefix: string, unitId: string, kind: Item['kind']) => (w: { en: string; he: string; tr: string; emoji: string }, i: number): Item => ({
  id: `${prefix}-${unitId}-${i}`,
  kind,
  lang: 'es',
  ...w,
});
const esLetterById = new Map(esData.letters.map((l) => [l.letter, l]));

export const ES_STAGES: Stage[] = [
  {
    id: 'es-first',
    lang: 'es',
    title: 'צעדים ראשונים',
    emoji: '🐣',
    color: '#a78bfa',
    units: esData.first.map((u) => ({
      id: `es-first-${u.id}`,
      stageId: 'es-first',
      title: u.title,
      emoji: u.emoji,
      easy: true,
      games: ['listen', 'memory', 'moles', 'yesno', 'fishing', 'feed', 'reveal', 'shadow', 'race', 'boxes', 'spy', 'frog', 'parrot'] as GameId[],
      items: u.words.map(esItem('ESF', u.id, 'word')),
    })),
  },
  {
    id: 'es-words',
    lang: 'es',
    title: 'מילים ראשונות',
    emoji: '🧸',
    color: '#60a5fa',
    requires: 'es-first',
    units: esData.words.map((u) => ({
      id: `es-words-${u.id}`,
      stageId: 'es-words',
      title: u.title,
      emoji: u.emoji,
      // "build the word" only where there are enough short words (Spanish words are often long)
      games: (['listen', 'moles', 'match', 'memory', 'balloons', 'build', 'yesno', 'fishing', 'echo', 'feed', 'missing', 'reveal', 'shadow', 'race', 'boxes', 'spy', 'frog', 'parrot'] as GameId[]).filter(
        (g) => g !== 'build' || u.words.filter((w) => buildable({ id: '', kind: 'word', ...w })).length >= 5,
      ),
      items: u.words.map(esItem('ESW', u.id, 'word')),
    })),
  },
  {
    id: 'es-sentences',
    lang: 'es',
    title: 'משפטים קצרים',
    emoji: '💬',
    color: '#34d399',
    requires: 'es-words',
    requiresCount: 3,
    units: esData.sentences.map((u) => ({
      id: `es-sent-${u.id}`,
      stageId: 'es-sentences',
      title: u.title,
      emoji: u.emoji,
      games: ['listen', 'moles', 'memory', 'yesno', 'fishing', 'missing', 'reveal', 'shadow', 'race', 'spy', 'frog', 'parrot'] as GameId[],
      items: u.sentences.map(esItem('ESS', u.id, 'sentence')),
    })),
  },
  {
    id: 'es-conversation',
    lang: 'es',
    title: 'שיחה וסיפורים',
    emoji: '📖',
    color: '#fbbf24',
    requires: 'es-sentences',
    // 11 = the number of sentence stations before more were added, so nothing that was open closes again
    requiresCount: 11,
    units: [
      ...esData.qa.map((u) => ({
        id: `es-qa-${u.id}`,
        stageId: 'es-conversation',
        title: u.title,
        emoji: u.emoji,
        games: ['qa', 'listen', 'order', 'yesno', 'reveal', 'race', 'parrot'] as GameId[],
        items: u.items.map((s, i): Item => ({ id: `ESQ-${u.id}-${i}`, kind: 'qa', lang: 'es', ...s })),
      })),
      ...esData.stories.map((u) => ({
        id: `es-story-${u.id}`,
        stageId: 'es-conversation',
        title: u.title,
        emoji: u.emoji,
        story: true,
        games: ['listen', 'order', 'yesno', 'fishing', 'reveal', 'race', 'parrot'] as GameId[],
        items: u.sentences.map(esItem('EST', u.id, 'sentence')),
      })),
    ],
  },
  {
    id: 'es-letters',
    lang: 'es',
    title: 'אותיות',
    emoji: '🔤',
    color: '#f472b6',
    requires: 'es-sentences',
    // 11 = the number of sentence stations before more were added, so nothing that was open closes again
    requiresCount: 11,
    units: esData.letterGroups.map((group, i) => ({
      id: `es-letters-${i + 1}`,
      stageId: 'es-letters',
      title: `${group[0]}–${group[group.length - 1]}`,
      emoji: esLetterById.get(group[0])!.emoji,
      games: ['listen', 'moles', 'balloons', 'match', 'memory', 'fishing', 'yesno', 'echo', 'feed', 'reveal', 'race', 'boxes', 'spy', 'frog', 'parrot'] as GameId[],
      items: group.map((L): Item => {
        const l = esLetterById.get(L)!;
        return {
          id: `ESL-${L}`,
          kind: 'letter',
          lang: 'es',
          en: L,
          lower: L.toLowerCase(),
          sayAs: l.name,
          he: `${l.word} · ${l.wordHe}`,
          tr: l.tr,
          sound: l.sound,
          emoji: l.emoji,
          example: { en: l.word, he: l.wordHe, tr: l.wordTr, emoji: l.emoji },
        };
      }),
    })),
  },
];

// Shadows of colored circles, number keycaps and shapes all look alike: no shadow game in those topics.
for (const st of [...STAGES, ...AR_STAGES, ...ES_STAGES])
  for (const u of st.units) if (/colors|numbers|shapes/.test(u.id)) u.games = u.games.filter((g) => g !== 'shadow');

/** The map of the language she is learning. */
export const stagesFor = (lang: Lang = 'en'): Stage[] => (lang === 'ar' ? AR_STAGES : lang === 'es' ? ES_STAGES : STAGES);
export const ALL_STAGES: Stage[] = [...STAGES, ...AR_STAGES, ...ES_STAGES];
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
  feed: { id: 'feed', title: 'המפלצת הרעבה', emoji: '🦖', instruction: (k) => (k === 'letter' ? 'הקשיבי איזו אות המפלצת רוצה ותני לה' : 'הקשיבי מה המפלצת רוצה לאכול ותני לה') },
  missing: { id: 'missing', title: 'מה נעלם?', emoji: '🎩', instruction: () => 'הסתכלי והקשיבי. הכובע הקסום מעלים תמונה – מה נעלם?' },
  spy: { id: 'spy', title: 'אני מחפשת…', emoji: '🔍', instruction: (k) => (k === 'letter' ? 'הקשיבי ומצאי את האות בתמונה הגדולה' : 'הקשיבי ומצאי בתמונה הגדולה') },
  frog: { id: 'frog', title: 'הצפרדע הקופצת', emoji: '🐸', instruction: () => 'הקשיבי – ועזרי לצפרדע לקפוץ לעלה הנכון' },
  parrot: { id: 'parrot', title: 'התוכי המדבר', emoji: '🦜', instruction: () => 'הקשיבי לתוכי – ותגידי כמוהו בקול' },
  shadow: { id: 'shadow', title: 'הצל הנכון', emoji: '🌑', instruction: () => 'הקשיבי ומצאי את הצל הנכון' },
  race: { id: 'race', title: 'מרוץ', emoji: '🏎️', instruction: (k) => (k === 'letter' ? 'הקשיבי ובחרי את האות – והמכונית נוסעת לדגל' : 'הקשיבי ובחרי – והמכונית נוסעת לדגל') },
  boxes: { id: 'boxes', title: 'קופסאות הפתעה', emoji: '🎁', instruction: () => 'הסתכלי טוב – הקופסאות מתערבבות! איפה מסתתרת התמונה?' },
  reveal: { id: 'reveal', title: 'התמונה המסתתרת', emoji: '🖼️', instruction: (k) => (k === 'letter' ? 'הקשיבי ובחרי את האות – וגלי את התמונה המסתתרת' : 'הקשיבי ובחרי – וגלי את התמונה המסתתרת') },
  yesno: { id: 'yesno', title: 'נכון או לא?', emoji: '👍', instruction: (k) => (k === 'letter' ? 'הקשיבי: זו האות? 👍 כן, 👎 לא' : 'הקשיבי: זה מתאים לתמונה? 👍 כן, 👎 לא') },
  fishing: { id: 'fishing', title: 'דיג', emoji: '🎣', instruction: (k) => (k === 'letter' ? 'הקשיבי ודוגי את הדג עם האות הנכונה' : 'הקשיבי ודוגי את הדג עם התמונה הנכונה') },
  echo: { id: 'echo', title: 'שמעי וזכרי', emoji: '🧠', instruction: (k) => (k === 'letter' ? 'הקשיבי והקישי על האותיות לפי הסדר' : 'הקשיבי והקישי על התמונות לפי הסדר') },
  moles: { id: 'moles', title: 'אוגרים במחבוא', emoji: '🐹', instruction: (k) => (k === 'letter' ? 'הקשיבי ותפסי את האוגר עם האות הנכונה' : 'הקשיבי ותפסי את האוגר עם התמונה הנכונה') },
  qa: { id: 'qa', title: 'עני על השאלה', emoji: '💬', instruction: () => 'הקשיבי לשאלה ובחרי את התשובה' },
};

/** Words usable in "build the word": letters only, short. */
export function buildable(it: Item) {
  return it.kind === 'word' && /^[a-zñáéíóúü]{2,6}$/.test(it.en);
}
