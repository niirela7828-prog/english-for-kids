import { describe, expect, it } from 'vitest';
import { ALL_UNITS, AR_STAGES, ES_STAGES, STAGES, buildable, getStage } from '../lib/curriculum';

describe('content', () => {
  it('has 26 letters in groups of 4–5', () => {
    const letters = getStage('letters').units;
    expect(letters.flatMap((u) => u.items).length).toBe(26);
    letters.forEach((u) => expect(u.items.length).toBeGreaterThanOrEqual(4));
    letters.forEach((u) => expect(u.items.length).toBeLessThanOrEqual(5));
  });

  it('word topics have 8–10 words', () => {
    getStage('words').units.forEach((u) => {
      expect(u.items.length, u.id).toBeGreaterThanOrEqual(8);
      expect(u.items.length, u.id).toBeLessThanOrEqual(10);
    });
  });

  it('first-steps stations are tiny: 3 picture words each', () => {
    const units = getStage('first').units;
    expect(units.length).toBeGreaterThanOrEqual(8);
    units.forEach((u) => {
      expect(u.easy, u.id).toBe(true);
      expect(u.items.length, u.id).toBe(3);
      expect(u.games, u.id).not.toContain('match'); // needs reading
      expect(u.games, u.id).not.toContain('build');
    });
  });

  it('every item is complete and ids are unique', () => {
    const ids = new Set<string>();
    for (const u of ALL_UNITS)
      for (const it of u.items) {
        expect(ids.has(it.id), it.id).toBe(false);
        ids.add(it.id);
        for (const k of ['en', 'he', 'tr', 'emoji'] as const) expect(it[k], `${it.id}.${k}`).toBeTruthy();
        if (it.kind === 'qa') expect(it.q?.en).toBeTruthy();
      }
  });

  it('pictures are distinct inside a unit (so "listen & choose" is fair)', () => {
    for (const u of ALL_UNITS) {
      const emojis = u.items.map((i) => (i.kind === 'letter' ? i.en : i.emoji));
      expect(new Set(emojis).size, u.id).toBe(emojis.length);
    }
  });

  it('every word unit has enough words for "build the word"', () => {
    getStage('words').units.forEach((u) => expect(u.items.filter(buildable).length, u.id).toBeGreaterThanOrEqual(5));
  });

  it('Arabic: first steps (3 words), words and sentences – all in Arabic script, by ear and pictures', () => {
    expect(AR_STAGES.map((s) => s.id)).toEqual(['ar-first', 'ar-words', 'ar-sentences', 'ar-conversation', 'ar-letters']);
    AR_STAGES[0].units.forEach((u) => {
      expect(u.easy).toBe(true);
      expect(u.items.length).toBe(3);
    });
    for (const s of AR_STAGES)
      for (const u of s.units) {
        // by ear and pictures only – no reading games in Arabic
        for (const g of ['match', 'build', 'order', 'balloons']) expect(u.games, u.id).not.toContain(g);
        expect(u.games, u.id).toContain(u.id.startsWith('ar-qa-') ? 'qa' : 'moles');
        for (const it of u.items) {
          expect(it.lang, it.id).toBe('ar');
          expect(it.en, it.id).toMatch(/[\u0600-\u06FF]/);
          expect(it.tr, it.id).toMatch(/[\u05D0-\u05EA]/); // Hebrew transliteration
        }
      }
  });

  it('Arabic has everything English has (same number of word topics, sentence stations, Q&A stations and stories)', () => {
    const count = (id: string, f: (u: { id: string; story?: boolean }) => boolean = () => true) => getStage(id).units.filter(f).length;
    expect(count('ar-words')).toBe(count('words'));
    expect(count('ar-sentences')).toBe(count('sentences'));
    expect(count('ar-conversation', (u) => !!u.story)).toBe(count('conversation', (u) => !!u.story));
    expect(count('ar-conversation', (u) => !u.story)).toBe(count('conversation', (u) => !u.story));
    expect(count('ar-first')).toBe(count('first'));
    getStage('ar-conversation').units.filter((u) => !u.story).forEach((u) => u.items.forEach((it) => expect(it.q?.en, it.id).toMatch(/[\u0600-\u06FF]/)));
  });

  it('Arabic letters: all 28, in groups of 4, each with its spoken name and an example word', () => {
    const units = getStage('ar-letters').units;
    const items = units.flatMap((u) => u.items);
    expect(items.length).toBe(28);
    expect(new Set(items.map((i) => i.en)).size).toBe(28);
    units.forEach((u) => expect(u.items.length).toBe(4));
    for (const it of items) {
      expect(it.kind).toBe('letter');
      expect(it.sayAs, it.id).toMatch(/^[\u0600-\u06FF]+$/);
      expect(it.example?.en, it.id).toMatch(/^[\u0600-\u06FF]+$/);
      expect(it.example!.en.startsWith(it.en) || (it.en === 'ا' && it.example!.en.startsWith('أ')), it.id).toBe(true);
    }
    expect(getStage('ar-letters').requires).toBe('ar-sentences');
  });

  it('Spanish has the same map as English, with the same games', () => {
    expect(ES_STAGES.map((s) => s.id)).toEqual(['es-first', 'es-words', 'es-sentences', 'es-conversation', 'es-letters']);
    const en = ['first', 'words', 'sentences', 'conversation', 'letters'];
    ES_STAGES.forEach((s, i) => {
      const e = getStage(en[i]);
      expect(s.requires ?? null, s.id).toBe(e.requires ? `es-${e.requires}` : null);
      if (s.requires !== 'es-sentences') expect(s.requiresCount, s.id).toBe(e.requiresCount);
      if (s.id !== 'es-letters') expect(s.units.length, s.id).toBeGreaterThanOrEqual(e.units.length);
      expect(s.units[0].games, s.id).toEqual(e.units[0].games);
      expect(s.units.filter((u) => u.story).length, s.id).toBe(e.units.filter((u) => u.story).length);
    });
    for (const s of ES_STAGES)
      for (const u of s.units) {
        if (s.id === 'es-first') {
          expect(u.easy, u.id).toBe(true);
          expect(u.items.length, u.id).toBe(3);
        }
        for (const it of u.items) {
          expect(it.lang, it.id).toBe('es');
          expect(it.en, it.id).toMatch(/^[¡¿A-Za-zÁÉÍÓÚÜÑáéíóúüñ ,.!?'-]+$/);
          expect(it.tr, it.id).toMatch(/[\u0590-\u05FF]/); // Hebrew transliteration
          if (it.kind === 'qa') expect(it.q?.en, it.id).toMatch(/^¿.*\?$/);
        }
      }
  });

  it('Spanish letters: all 27 (with Ñ), each with its spoken name and an example word that has the letter', () => {
    const items = getStage('es-letters').units.flatMap((u) => u.items);
    expect(items.map((i) => i.en).join('')).toBe('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ');
    for (const it of items) {
      expect(it.sayAs, it.id).toBeTruthy();
      expect(it.lower, it.id).toBe(it.en.toLowerCase());
      expect(it.example!.en.toLowerCase(), it.id).toContain(it.lower);
    }
  });

  it('Spanish "build the word" only where there are enough short words – and in most topics', () => {
    const withBuild = getStage('es-words').units.filter((u) => u.games.includes('build'));
    withBuild.forEach((u) => expect(u.items.filter(buildable).length, u.id).toBeGreaterThanOrEqual(5));
    expect(withBuild.length).toBeGreaterThanOrEqual(16);
  });

  it('all three languages have the same stages, word topics and sentence stations', () => {
    const langs = [STAGES, AR_STAGES, ES_STAGES];
    for (const stages of langs) {
      expect(stages.map((s) => s.title)).toEqual(STAGES.map((s) => s.title));
      expect(stages.map((s) => s.emoji)).toEqual(STAGES.map((s) => s.emoji));
      stages.slice(0, 4).forEach((s, i) => {
        expect(s.units.length, s.id).toBe(STAGES[i].units.length);
        expect(s.units.filter((u) => u.story).length, s.id).toBe(STAGES[i].units.filter((u) => u.story).length);
      });
      // the same topics, in the same order
      const topic = (u: { id: string }) => u.id.replace(/^(ar-|es-)?(words|sent)-/, '');
      const sameTopic: Record<string, string> = { nature: 'weather', actions: 'verbs', ana: 'i-am', ara: 'i-see', uhibb: 'i-like', hatha: 'this-is', urid: 'i-want', lawn: 'colors-of', inda: 'i-have', kayf: 'how-are-you' };
      const words = stages[1].units.map(topic).map((t) => sameTopic[t] ?? t);
      expect(words.slice(0, 16).filter((t, i) => t !== STAGES[1].units.map(topic)[i])).toEqual([]);
      expect(words.slice(16)).toEqual(STAGES[1].units.map(topic).slice(16));
      expect(stages[2].units.slice(11).map(topic)).toEqual(STAGES[2].units.slice(11).map(topic));
    }
  });

  it('the new games are in every language: true-or-false, fishing and listen-and-remember', () => {
    for (const stages of [STAGES, AR_STAGES, ES_STAGES]) {
      const games = new Set(stages.flatMap((s) => s.units.flatMap((u) => u.games)));
      for (const g of ['yesno', 'fishing', 'echo', 'feed', 'missing', 'reveal', 'shadow', 'race', 'boxes', 'spy', 'frog', 'parrot'] as const) expect(games.has(g), `${stages[0].id} ${g}`).toBe(true);
      // little ones get the by-ear ones
      expect(stages[0].units[0].games).toEqual(expect.arrayContaining(['yesno', 'fishing', 'feed', 'reveal', 'shadow', 'race']));
      // look-alike shadows (colors, numbers, shapes) get no shadow game
      for (const u of stages.flatMap((s) => s.units)) if (/colors|numbers|shapes/.test(u.id)) expect(u.games, u.id).not.toContain('shadow');
      expect(stages.flatMap((s) => s.units).filter((u) => /colors/.test(u.id)).length).toBeGreaterThan(0);
    }
  });
});
