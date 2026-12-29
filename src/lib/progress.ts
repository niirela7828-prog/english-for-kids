import type { Profile, Stage, Unit } from './types';
import { getStage, stagesFor } from './curriculum';

export const PASS_STARS = 2;

/** Practice games that can't be failed (the speaking parrot) don't count toward passing a station. */
export const PRACTICE_GAMES = new Set(['parrot']);
export const unitBest = (p: Profile, u: Unit) =>
  Math.max(0, ...Object.entries(p.stars[u.id] ?? {}).filter(([g]) => !PRACTICE_GAMES.has(g)).map(([, n]) => n));
/** First-steps stations pass with any finished game (1 star) – never block a 4-year-old. */
export const unitPassed = (p: Profile, u: Unit) => unitBest(p, u) >= (u.easy ? 1 : PASS_STARS);
export const stageComplete = (p: Profile, s: Stage) => s.units.every((u) => unitPassed(p, u));

/** A stage opens once the stage it requires is complete – or once `requiresCount` of its stations are passed. */
export const stageUnlocked = (p: Profile, s: Stage) => {
  if (!s.requires) return true;
  const req = getStage(s.requires);
  if (s.requiresCount) return req.units.filter((u) => unitPassed(p, u)).length >= s.requiresCount;
  return stageComplete(p, req);
};

/** Inside a stage, units open one after another (2+ stars on the previous unit). Played units stay open. */
export const unitUnlocked = (p: Profile, u: Unit) => {
  const s = getStage(u.stageId);
  if (!stageUnlocked(p, s)) return false;
  const i = s.units.indexOf(u);
  // a station she already played always stays open (even if it moved on the map)
  return i <= 0 || unitPassed(p, s.units[i - 1]) || Object.keys(p.stars[u.id] ?? {}).length > 0;
};

/** The next station of every open stage of the language she is learning (stages in map order). */
export function frontierUnits(p: Profile): Unit[] {
  const out: Unit[] = [];
  for (const s of stagesFor(p.lang)) {
    const u = s.units.find((x) => unitUnlocked(p, x) && !unitPassed(p, x));
    if (u) out.push(u);
  }
  return out;
}

/**
 * Where new material comes from. When several stages are open (e.g. words and sentences),
 * they take turns: a word station, then a sentence station, and so on.
 */
export function frontierUnit(p: Profile): Unit | null {
  const cands = frontierUnits(p);
  if (cands.length <= 1) return cands[0] ?? null;
  const stages = cands.map((u) => getStage(u.stageId));
  const passed = stages.reduce((n, s) => n + s.units.filter((u) => unitPassed(p, u)).length, 0);
  return cands[passed % cands.length];
}

export const stageStars = (p: Profile, s: Stage) => s.units.reduce((n, u) => n + unitBest(p, u), 0);

export const accuracyToStars = (acc: number) => (acc >= 0.9 ? 3 : acc >= 0.65 ? 2 : 1);
