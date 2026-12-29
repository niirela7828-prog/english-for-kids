import { useState } from 'react';
import { useProfile } from '../lib/store';
import { unitsFor } from '../lib/curriculum';
import { frontierUnit, unitPassed } from '../lib/progress';
import { reviewItems } from '../lib/srs';
import { DAILY_BONUS, newBadges } from '../lib/rewards';
import type { Profile } from '../lib/types';
import { pick, shuffle, todayKey } from '../lib/util';
import { Quest, type Step } from './Quest';

/** ~10 minutes: new material from the current station + spaced review of older words. */
function planLesson(p: Profile): Step[] {
  const units = unitsFor(p.lang);
  const passed = units.filter((u) => unitPassed(p, u));
  const cur = frontierUnit(p) ?? pick(units);
  const steps: Step[] = [];

  if (!p.learned[cur.id]) steps.push({ type: 'learn', unit: cur });
  steps.push({ type: 'game', game: cur.games[0], pool: cur.items, unitId: cur.id });

  if (cur.easy) {
    // little ones: short – the new station, a review of earlier first-steps words, one more game
    const old = passed.filter((u) => u.easy).flatMap((u) => u.items);
    if (old.length >= 3) steps.push({ type: 'game', game: 'listen', pool: [...cur.items, ...shuffle(old).slice(0, 6)], review: true });
    steps.push({ type: 'game', game: pick(['memory', 'moles', 'yesno', 'fishing', 'feed', 'reveal', 'shadow', 'race', 'spy', 'frog'] as const), pool: cur.items, unitId: cur.id });
    return steps;
  }

  // Review: words that were hard or are due, from stations already passed (same kind → fair distractors)
  const seen = passed.flatMap((u) => u.items).filter((i) => p.words[i.id]);
  const due = reviewItems(p, seen, 8);
  if (due.length) {
    const kind = due[0].kind;
    const pool = seen.filter((i) => i.kind === kind);
    if (pool.length >= 4)
      steps.push({ type: 'game', game: kind === 'letter' || kind === 'word' ? pick(['balloons', 'moles', 'fishing'] as const) : pick(['listen', 'yesno'] as const), pool, review: true });
  }

  steps.push({ type: 'game', game: cur.games[1] ?? cur.games[0], pool: cur.items, unitId: cur.id });
  const third = cur.games[2] ?? cur.games[0];
  // mix the new station with older words for the last game when possible
  const sameKindOld = seen.filter((i) => i.kind === cur.items[0].kind);
  const mixPool = sameKindOld.length >= 4 && third !== 'build' && third !== 'order' ? [...cur.items, ...sameKindOld.slice(0, 8)] : cur.items;
  steps.push({ type: 'game', game: third, pool: mixPool, unitId: mixPool === cur.items ? cur.id : undefined });
  return steps;
}

export function DailyLesson() {
  const { p, update } = useProfile();
  const [steps] = useState(() => planLesson(p));

  const complete = () => {
    const d = todayKey();
    const bonus = p.daily[d] ? 0 : DAILY_BONUS;
    const earned = newBadges({ ...p, daily: { ...p.daily, [d]: true } });
    update((prof) => ({
      ...prof,
      coins: prof.coins + bonus,
      xp: prof.xp + 30,
      daily: { ...prof.daily, [d]: true },
      badges: [...new Set([...prof.badges, ...earned.map((b) => b.id)])],
    }));
  };

  return <Quest title="הרפתקת היום" emoji="☀️" steps={steps} greeting={`היי ${p.name}! מוכנה להרפתקה?`} onComplete={complete} />;
}
