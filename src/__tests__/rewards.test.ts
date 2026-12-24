import { describe, expect, it } from 'vitest';
import { newProfile } from '../lib/store';
import { OUTFITS, STICKERS, applySurprise, playerLevel, rollSurprise, xpForAnswer, xpForLevel } from '../lib/rewards';

describe('player level', () => {
  it('starts at level 1 and grows with XP', () => {
    expect(playerLevel(0).level).toBe(1);
    expect(playerLevel(xpForLevel(2)).level).toBe(2);
    expect(playerLevel(xpForLevel(5) - 1).level).toBe(4);
    const { progress } = playerLevel(xpForLevel(3) + (xpForLevel(4) - xpForLevel(3)) / 2);
    expect(progress).toBeCloseTo(0.5);
  });

  it('gives more XP for first tries and combos (capped)', () => {
    expect(xpForAnswer(false, 0)).toBeLessThan(xpForAnswer(true, 0));
    expect(xpForAnswer(true, 3)).toBeGreaterThan(xpForAnswer(true, 1));
    expect(xpForAnswer(true, 50)).toBe(xpForAnswer(true, 5));
  });
});

describe('treasure chest', () => {
  it('a big chest always gives an item while there are items left', () => {
    const p = newProfile('x', '🐱');
    for (let i = 0; i < 20; i++) expect(rollSurprise(p, true).kind).not.toBe('coins');
  });

  it('gives coins when everything cheap is already owned', () => {
    const p = { ...newProfile('x', '🐱'), stickers: STICKERS.map((s) => s.id), outfits: OUTFITS.map((o) => o.id) };
    expect(rollSurprise(p, true).kind).toBe('coins');
  });

  it('applying a surprise adds it once', () => {
    const p = newProfile('x', '🐱');
    const s = { kind: 'outfit' as const, outfit: OUTFITS[0] };
    const once = applySurprise(p, s);
    expect(applySurprise(once, s).outfits).toEqual([OUTFITS[0].id]);
    expect(applySurprise(p, { kind: 'coins', amount: 7 }).coins).toBe(7);
  });
});
