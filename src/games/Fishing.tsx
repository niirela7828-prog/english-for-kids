import { useEffect, useRef, useState } from 'react';
import { choicesFor, distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import type { Item } from '../lib/types';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

interface Fish {
  key: number;
  item: Item;
  lane: number;
  dur: number;
  state: 'swim' | 'hit' | 'miss';
}
const LANES = 3;
const FISH = ['🐟', '🐠', '🐡'];
/** the swimming fish never looks like the picture it carries ("fish" rides on a 🐠, not on a 🐟) */
const fishFor = (f: Fish) => {
  const kinds = FISH.filter((e) => e !== f.item.emoji);
  return kinds[f.key % kinds.length];
};

/** דיג – fish swim by carrying pictures; catch the one you heard. Missing costs nothing – more fish come. */
export default function Fishing({ pool, targets, level, easy, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [fish, setFish] = useState<Fish[]>([]);
  const target = targets[q];
  const keyRef = useRef(0);
  const solved = useRef(false);
  const sinceTarget = useRef(1);
  const laneAt = useRef<number[]>(Array(LANES).fill(0));

  useEffect(() => {
    solved.current = false;
    sinceTarget.current = 1;
    setFish([]);
    const say = setTimeout(() => speakItem(target, { queue: true }), 350);
    const choices = distractors(pool, target, choicesFor(level) + 1);
    const dur = easy ? 11 : level <= 1 ? 9 : level === 2 ? 7.5 : 6;
    const spawn = () => {
      if (solved.current) return;
      setFish((fs) => {
        const swimming = fs.filter((f) => f.state === 'swim');
        if (swimming.length >= (easy ? 3 : 4)) return fs;
        const targetSwims = swimming.some((f) => f.item.id === target.id);
        const showTarget = !targetSwims && (sinceTarget.current >= 2 || Math.random() < 0.45 || !choices.length);
        const others = choices.filter((c) => !swimming.some((f) => f.item.id === c.id));
        if (!showTarget && !others.length) return fs;
        const item = showTarget ? target : others[Math.floor(Math.random() * others.length)];
        sinceTarget.current = showTarget ? 0 : sinceTarget.current + 1;
        // the lane that has been free the longest
        const lane = laneAt.current.indexOf(Math.min(...laneAt.current));
        laneAt.current[lane] = Date.now();
        return [...fs, { key: ++keyRef.current, item, lane, dur: dur * (0.9 + Math.random() * 0.2), state: 'swim' }];
      });
    };
    const first = window.setTimeout(spawn, 500);
    const iv = window.setInterval(spawn, easy ? 2600 : level <= 1 ? 2100 : level === 2 ? 1700 : 1400);
    return () => {
      clearTimeout(say);
      clearTimeout(first);
      clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const gone = (key: number) => setFish((fs) => fs.filter((f) => f.key !== key || f.state === 'hit'));

  const catchFish = (f: Fish) => {
    if (f.state !== 'swim' || solved.current) return;
    if (f.item.id === target.id) {
      solved.current = true;
      sfx.pop();
      setFish((fs) => fs.map((x) => (x.key === f.key ? { ...x, state: 'hit' } : x)));
      report(q, true);
      speakItem(target, { queue: true });
      setTimeout(() => {
        if (q + 1 >= targets.length) onDone();
        else setQ(q + 1);
      }, 1400);
    } else {
      setFish((fs) => fs.map((x) => (x.key === f.key ? { ...x, state: 'miss' } : x)));
      setTimeout(() => gone(f.key), 500);
      report(q, false);
      speakItem(target, { queue: true });
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <PlayButtons text={sayText(target)} he={heText(target)} />
      <div className="relative h-[58vh] max-h-[30rem] w-full max-w-3xl overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-300 via-sky-400 to-blue-600" dir="ltr">
        <div className="absolute inset-x-0 top-0 h-6 bg-white/30" />
        <span className="emoji absolute bottom-1 left-6 text-5xl">🪸</span>
        <span className="emoji absolute bottom-1 right-10 text-4xl">🌿</span>
        <span className="emoji absolute right-4 top-2 text-5xl">🎣</span>
        {fish.map((f) => (
          <button
            key={f.key}
            onClick={() => catchFish(f)}
            onAnimationEnd={(e) => e.target === e.currentTarget && gone(f.key)}
            aria-label="דג"
            className={`fish absolute flex items-center ${f.state === 'hit' ? 'caught' : ''} ${f.state === 'miss' ? 'opacity-30' : ''}`}
            style={{ top: `${8 + f.lane * 30}%`, animationDuration: `${f.dur}s` }}
          >
            <span className="emoji -mr-3 inline-block text-6xl [transform:scaleX(-1)] sm:text-7xl">{fishFor(f)}</span>
            <span className={`card grid h-20 min-w-20 place-items-center px-2 ${f.state === 'hit' ? 'bg-emerald-100 ring-4 ring-emerald-400' : ''} ${f.state === 'miss' ? 'animate-wiggle' : ''}`}>
              <Picture item={f.item} className={f.item.kind === 'letter' ? 'text-5xl' : 'text-6xl'} />
            </span>
            {f.state === 'hit' && <span className="emoji absolute -top-10 left-1/2 animate-floatUp text-5xl">⭐</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
