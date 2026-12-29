import { useState } from 'react';
import { useProfile } from '../lib/store';
import { getUnit } from '../lib/curriculum';
import type { GameId, Profile, Unit } from '../lib/types';
import { shuffle } from '../lib/util';
import { Quest, type Step } from './Quest';

/** A station's adventure: meet the new words (first time), then 3 games – the ones with fewest stars first. */
export function planUnitQuest(p: Profile, u: Unit): Step[] {
  const steps: Step[] = [];
  if (!p.learned[u.id]) steps.push({ type: 'learn', unit: u });
  const stars = (g: GameId) => p.stars[u.id]?.[g] ?? 0;
  if (u.easy) {
    // little ones: a short adventure – "listen & choose" and one more game
    const other = (['memory', 'moles', 'yesno', 'fishing', 'feed', 'reveal', 'shadow', 'race', 'spy', 'frog'] as GameId[]).sort((a, b) => stars(a) - stars(b) || Math.random() - 0.5)[0];
    (['listen', other] as GameId[]).forEach((g) => steps.push({ type: 'game', game: g, pool: u.items, unitId: u.id }));
    return steps;
  }
  let games = shuffle(u.games)
    .sort((a, b) => stars(a) - stars(b))
    .slice(0, 3);
  // a gentle start: "listen" first when it's in, and an arcade game for fun when available
  const isArcade = (g: GameId) => g === 'moles' || g === 'balloons' || g === 'fishing';
  const arcade = u.games.find((g) => isArcade(g) && !games.includes(g));
  if (arcade && !games.some(isArcade)) games = [...games.slice(0, 2), arcade];
  games.sort((a, b) => (a === 'listen' ? -1 : b === 'listen' ? 1 : 0));
  games.forEach((g) => steps.push({ type: 'game', game: g, pool: u.items, unitId: u.id }));
  return steps;
}

export function UnitQuest({ unitId }: { unitId: string }) {
  const { p, update } = useProfile();
  const u = getUnit(unitId);
  const [steps] = useState(() => planUnitQuest(p, u));
  return (
    <Quest
      title={u.title}
      emoji={u.emoji}
      steps={steps}
      greeting="יוצאות להרפתקה! 🗺️"
      onComplete={() => update((prof) => ({ ...prof, xp: prof.xp + 20 }))}
    />
  );
}
