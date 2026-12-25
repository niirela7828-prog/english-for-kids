import type { Profile, Stage, Unit } from './types';
import { STAGES, getStage } from './curriculum';

export const PASS_STARS = 2;

export const unitBest = (p: Profile, u: Unit) => Math.max(0, ...Object.values(p.stars[u.id] ?? {}));
/** First-steps stations pass with any finished game (1 star) – never block a 4-year-old. */
export const unitPassed = (p: Profile, u: Unit) => unitBest(p, u) >= (u.easy ? 1 : PASS_STARS);
export const stageComplete = (p: Profile, s: Stage) => s.units.every((u) => unitPassed(p, u));

/** A stage opens once the stage it requires is complete (letters and words both open after first steps). */
export const stageUnlocked = (p: Profile, s: Stage) => !s.requires || stageComplete(p, getStage(s.requires));

/** Inside a stage, units open one after another (2+ stars on the previous unit). */
export const unitUnlocked = (p: Profile, u: Unit) => {
  const s = STAGES.find((st) => st.id === u.stageId)!;
  if (!stageUnlocked(p, s)) return false;
  const i = s.units.indexOf(u);
  return i <= 0 || unitPassed(p, s.units[i - 1]);
};

/** The first open unit that isn't passed yet – where new material comes from. */
export function frontierUnit(p: Profile): Unit | null {
  for (const s of STAGES) for (const u of s.units) if (unitUnlocked(p, u) && !unitPassed(p, u)) return u;
  return null;
}

export const stageStars = (p: Profile, s: Stage) => s.units.reduce((n, u) => n + unitBest(p, u), 0);

export const accuracyToStars = (acc: number) => (acc >= 0.9 ? 3 : acc >= 0.65 ? 2 : 1);
