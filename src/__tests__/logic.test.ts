import { describe, expect, it } from 'vitest';
import { newProfile } from '../lib/store';
import { pickTargets, updateStat, reviewItems } from '../lib/srs';
import { frontierUnit, stageUnlocked, unitUnlocked, accuracyToStars } from '../lib/progress';
import { STAGES, getStage, isEasyPool, stagesFor } from '../lib/curriculum';
import { streak, todayKey } from '../lib/util';

describe('progression', () => {
  const first = getStage('first');
  const words = getStage('words');
  const letters = getStage('letters');

  it('starts with the first-steps stage for little ones', () => {
    const p = newProfile('x', '🐱');
    expect(STAGES[0].id).toBe('first');
    expect(unitUnlocked(p, first.units[0])).toBe(true);
    expect(unitUnlocked(p, first.units[1])).toBe(false);
    expect(stageUnlocked(p, words)).toBe(false);
    expect(stageUnlocked(p, letters)).toBe(false);
    expect(frontierUnit(p)?.id).toBe(first.units[0].id);
  });

  it('first-steps stations pass with 1 star', () => {
    const p = newProfile('x', '🐱');
    p.stars[first.units[0].id] = { listen: 1 };
    expect(unitUnlocked(p, first.units[1])).toBe(true);
  });

  it('after first steps: words open, letters wait for later', () => {
    const p = newProfile('x', '🐱');
    first.units.forEach((u) => (p.stars[u.id] = { listen: 1 }));
    expect(stageUnlocked(p, words)).toBe(true);
    expect(stageUnlocked(p, letters)).toBe(false);
    expect(stageUnlocked(p, getStage('sentences'))).toBe(false);
    expect(frontierUnit(p)?.id).toBe('words-colors');
  });

  it('other stations still need 2 stars', () => {
    const p = newProfile('x', '🐱');
    first.units.forEach((u) => (p.stars[u.id] = { listen: 1 }));
    p.stars['words-colors'] = { listen: 1 };
    expect(unitUnlocked(p, words.units[1])).toBe(false);
    p.stars['words-colors'] = { listen: 1, match: 2 };
    expect(unitUnlocked(p, words.units[1])).toBe(true);
  });

  it('the speaking parrot is practice only: it never opens the next station', () => {
    const p = newProfile('x', '🐱');
    p.stars[first.units[0].id] = { parrot: 3 };
    expect(unitUnlocked(p, first.units[1])).toBe(false);
    first.units.forEach((u) => (p.stars[u.id] = { listen: 1 }));
    p.stars['words-colors'] = { parrot: 3, listen: 1 };
    expect(unitUnlocked(p, words.units[1])).toBe(false);
  });

  it('sentences open after 3 word stations, then words and sentences take turns', () => {
    const p = newProfile('x', '🐱');
    const sentences = getStage('sentences');
    first.units.forEach((u) => (p.stars[u.id] = { listen: 1 }));
    words.units.slice(0, 2).forEach((u) => (p.stars[u.id] = { listen: 2 }));
    expect(stageUnlocked(p, sentences)).toBe(false);
    p.stars[words.units[2].id] = { listen: 2 };
    expect(stageUnlocked(p, sentences)).toBe(true);
    const seen: string[] = [];
    for (let k = 0; k < 4; k++) {
      const u = frontierUnit(p)!;
      seen.push(u.stageId);
      p.stars[u.id] = { listen: 2 };
    }
    expect(seen).toEqual(['sentences', 'words', 'sentences', 'words']);
  });

  it('letters open only after the sentences stage', () => {
    const p = newProfile('x', '🐱');
    first.units.forEach((u) => (p.stars[u.id] = { listen: 1 }));
    words.units.slice(0, 3).forEach((u) => (p.stars[u.id] = { listen: 2 }));
    getStage('sentences').units.forEach((u) => (p.stars[u.id] = { listen: 2 }));
    expect(stageUnlocked(p, letters)).toBe(true);
    expect(stageUnlocked(p, getStage('conversation'))).toBe(true);
  });

  it('little-ones mode only for first-steps words', () => {
    expect(isEasyPool(first.units[0].items)).toBe(true);
    expect(isEasyPool([...first.units[0].items, ...words.units[0].items])).toBe(false);
    expect(isEasyPool(words.units[0].items)).toBe(false);
  });

  it('maps accuracy to stars', () => {
    expect(accuracyToStars(1)).toBe(3);
    expect(accuracyToStars(0.8)).toBe(2);
    expect(accuracyToStars(0.3)).toBe(1);
  });
});

describe('three languages', () => {
  it('new profiles learn English; Arabic has its own map and progress', () => {
    const p = newProfile('x', '🐱');
    expect(p.lang).toBe('en');
    p.stars['first-animals1'] = { listen: 3 }; // English progress
    p.lang = 'ar';
    expect(stagesFor('ar')[0].id).toBe('ar-first');
    expect(frontierUnit(p)?.id).toBe('ar-first-animals1');
    expect(stageUnlocked(p, getStage('ar-words'))).toBe(false);
    stagesFor('ar')[0].units.forEach((u) => (p.stars[u.id] = { listen: 1 }));
    expect(stageUnlocked(p, getStage('ar-words'))).toBe(true);
    // switching back: English progress is still there
    p.lang = 'en';
    expect(frontierUnit(p)?.id).toBe('first-colors1');
  });

  it('Spanish has its own map and progress, and does not touch English or Arabic', () => {
    const p = newProfile('x', '🐱');
    p.stars['first-animals1'] = { listen: 3 };
    p.stars['ar-first-animals1'] = { listen: 2 };
    p.lang = 'es';
    expect(frontierUnit(p)?.id).toBe('es-first-animals1');
    stagesFor('es')[0].units.forEach((u) => (p.stars[u.id] = { listen: 1 }));
    expect(stageUnlocked(p, getStage('es-words'))).toBe(true);
    expect(frontierUnit(p)?.id).toBe('es-words-colors');
    expect(isEasyPool(getStage('es-first').units[0].items)).toBe(true);
    p.lang = 'en';
    expect(frontierUnit(p)?.id).toBe('first-colors1');
    p.lang = 'ar';
    expect(frontierUnit(p)?.id).toBe('ar-first-colors1');
  });

  it('Arabic first steps use little-ones mode', () => {
    expect(isEasyPool(getStage('ar-first').units[0].items)).toBe(true);
    expect(isEasyPool(getStage('ar-words').units[0].items)).toBe(false);
  });
});

describe('spaced repetition', () => {
  it('mistakes reset the box and make the word due now', () => {
    const s = updateStat(updateStat(undefined, true), false, 1000);
    expect(s.box).toBe(0);
    expect(s.due).toBe(1000);
    expect(s.w).toBe(1);
  });

  it('prefers words with mistakes', () => {
    const p = newProfile('x', '🐱');
    const items = getStage('words').units[2].items;
    items.forEach((i) => (p.words[i.id] = { c: 5, w: 0, box: 4, due: Date.now() + 1e9 }));
    p.words[items[3].id] = { c: 0, w: 5, box: 0, due: 0 };
    let hits = 0;
    for (let k = 0; k < 50; k++) if (pickTargets(items, 3, p).some((i) => i.id === items[3].id)) hits++;
    expect(hits).toBeGreaterThan(45);
    expect(reviewItems(p, items, 5).map((i) => i.id)).toEqual([items[3].id]);
  });

  it('repeats items without back-to-back duplicates when the pool is small', () => {
    const p = newProfile('x', '🐱');
    const t = pickTargets(getStage('letters').units[2].items, 6, p);
    expect(t.length).toBe(6);
    t.forEach((it, i) => i && expect(it.id).not.toBe(t[i - 1].id));
  });
});

describe('streak', () => {
  it('counts consecutive days', () => {
    const d = (n: number) => {
      const x = new Date();
      x.setDate(x.getDate() - n);
      return todayKey(x);
    };
    expect(streak([d(0), d(1), d(2)])).toBe(3);
    expect(streak([d(1), d(2)])).toBe(2);
    expect(streak([d(0), d(2)])).toBe(1);
  });
  it('adding Arabic words and sentences does not lock anything she already opened', () => {
    const p = newProfile('א', '🦄');
    p.lang = 'ar';
    const pass = (id: string) => getStage(id).units.forEach((u) => (p.stars[u.id] = { listen: 2 }));
    pass('ar-first');
    // what she could have passed before (6 word topics, 5 sentence stations)
    getStage('ar-words').units.slice(0, 6).forEach((u) => (p.stars[u.id] = { listen: 2 }));
    getStage('ar-sentences').units.slice(0, 5).forEach((u) => (p.stars[u.id] = { listen: 2 }));
    expect(stageUnlocked(p, getStage('ar-letters'))).toBe(true);
    expect(stageUnlocked(p, getStage('ar-conversation'))).toBe(true);
    expect(stageUnlocked(p, getStage('ar-sentences'))).toBe(true);
  });
  it('adding Spanish words and sentences does not lock anything she already opened', () => {
    const p = newProfile('א', '🦄');
    p.lang = 'es';
    getStage('es-first').units.forEach((u) => (p.stars[u.id] = { listen: 2 }));
    // what she could have passed before (16 word topics, 11 sentence stations)
    getStage('es-words').units.slice(0, 16).forEach((u) => (p.stars[u.id] = { listen: 2 }));
    getStage('es-sentences').units.slice(0, 11).forEach((u) => (p.stars[u.id] = { listen: 2 }));
    expect(stageUnlocked(p, getStage('es-conversation'))).toBe(true);
    expect(stageUnlocked(p, getStage('es-letters'))).toBe(true);
    // and the new stations are open to play
    expect(unitUnlocked(p, getStage('es-words').units[16])).toBe(true);
    expect(unitUnlocked(p, getStage('es-sentences').units[11])).toBe(true);
  });
  it('a station she already played stays open even when stations move on the map', () => {
    const p = newProfile('א', '🦄');
    p.lang = 'ar';
    getStage('ar-first').units.forEach((u) => (p.stars[u.id] = { listen: 2 }));
    // before: Arabic words started with animals – she played animals, food and body
    for (const id of ['ar-words-animals', 'ar-words-food', 'ar-words-body']) p.stars[id] = { listen: 3 };
    const words = getStage('ar-words').units;
    for (const id of ['ar-words-animals', 'ar-words-food', 'ar-words-body']) expect(unitUnlocked(p, words.find((u) => u.id === id)!), id).toBe(true);
    expect(unitUnlocked(p, words[0])).toBe(true);
  });
});
