import { describe, expect, it } from 'vitest';
import { ALL_UNITS, AR_STAGES, buildable, getStage } from '../lib/curriculum';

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
        expect(u.games, u.id).toEqual(u.id.startsWith('ar-qa-') ? ['qa', 'listen', 'memory'] : ['listen', 'moles', 'memory']);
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
});
