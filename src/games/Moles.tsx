import { useEffect, useRef, useState } from 'react';
import { choicesFor, distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import type { Item } from '../lib/types';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

interface Pop {
  key: number;
  item: Item;
  state: 'up' | 'hit' | 'miss';
}

const HOLES = 6;

/** אוגרים במחבוא – hamsters pop out of holes holding pictures; tap the one you heard. Missing costs nothing. */
export default function Moles({ pool, targets, level, easy, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [holes, setHoles] = useState<(Pop | null)[]>(Array(HOLES).fill(null));
  const target = targets[q];
  const keyRef = useRef(0);
  const sinceTarget = useRef(0);
  const solved = useRef(false);
  const levelRef = useRef(level);
  levelRef.current = level;

  useEffect(() => {
    solved.current = false;
    sinceTarget.current = 1; // the first pop is likely the target
    setHoles(Array(HOLES).fill(null));
    const say = setTimeout(() => speakItem(target, { queue: true }), 350);
    const choices = distractors(pool, target, choicesFor(level) + 1);
    const timers: number[] = [];

    const spawn = () => {
      if (solved.current) return;
      const lv = levelRef.current;
      const upMs = easy ? 4800 : lv <= 1 ? 3400 : lv === 2 ? 2800 : 2200;
      const maxUp = lv <= 1 ? 2 : 3;
      setHoles((hs) => {
        const empty = hs.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0);
        if (hs.filter(Boolean).length >= maxUp || !empty.length) return hs;
        const showTarget =
          !hs.some((h) => h?.item.id === target.id) && (sinceTarget.current >= 2 || Math.random() < 0.45 || !choices.length);
        const item = showTarget ? target : choices[Math.floor(Math.random() * choices.length)];
        if (!showTarget && hs.some((h) => h?.item.id === item.id)) return hs;
        sinceTarget.current = showTarget ? 0 : sinceTarget.current + 1;
        const idx = empty[Math.floor(Math.random() * empty.length)];
        const key = ++keyRef.current;
        timers.push(
          window.setTimeout(() => setHoles((cur) => cur.map((h) => (h?.key === key && h.state === 'up' ? null : h))), upMs),
        );
        const next = [...hs];
        next[idx] = { key, item, state: 'up' };
        return next;
      });
    };
    timers.push(window.setTimeout(spawn, 700));
    const iv = window.setInterval(spawn, easy ? 1900 : level <= 1 ? 1500 : 1100);
    return () => {
      clearTimeout(say);
      clearInterval(iv);
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const bonk = (i: number) => {
    const h = holes[i];
    if (!h || h.state !== 'up' || solved.current) return;
    if (h.item.id === target.id) {
      solved.current = true;
      sfx.pop();
      setHoles((hs) => hs.map((x, j) => (j === i ? { ...x!, state: 'hit' } : null)));
      report(q, true);
      speakItem(target, { queue: true });
      setTimeout(() => {
        if (q + 1 >= targets.length) onDone();
        else setQ(q + 1);
      }, 1300);
    } else {
      setHoles((hs) => hs.map((x, j) => (j === i ? { ...x!, state: 'miss' } : x)));
      setTimeout(() => setHoles((hs) => hs.map((x) => (x?.key === h.key ? null : x))), 450);
      report(q, false);
      speakItem(target, { queue: true });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <PlayButtons text={sayText(target)} he={heText(target)} />
      <div className="grid w-full max-w-3xl grid-cols-3 gap-x-3 gap-y-1 rounded-[2rem] bg-gradient-to-b from-lime-200 to-emerald-300 p-3 sm:gap-x-8">
        {holes.map((h, i) => (
          <button key={i} onClick={() => bonk(i)} aria-label={h ? 'אוגר' : 'גומה'} className="relative h-[11.5rem] select-none overflow-hidden">
            {/* hamster + sign */}
            <span
              className={`absolute inset-x-0 bottom-7 flex flex-col items-center transition-transform duration-300 ease-out ${
                h ? (h.state === 'miss' ? 'translate-y-full' : 'translate-y-0') : 'translate-y-[120%]'
              }`}
            >
              {h && (
                <>
                  <span className={`card mb-[-6px] grid h-20 min-w-20 place-items-center px-2 ${h.state === 'hit' ? 'bg-emerald-100 ring-4 ring-emerald-400' : ''}`}>
                    <Picture item={h.item} className={h.item.kind === 'letter' ? 'text-5xl' : 'text-6xl'} />
                  </span>
                  <span className={`emoji text-6xl leading-none ${h.state === 'miss' ? 'animate-wiggle' : ''}`}>
                    {h.state === 'hit' ? '😵‍💫' : '🐹'}
                  </span>
                </>
              )}
            </span>
            {h?.state === 'hit' && <span className="emoji absolute inset-x-0 top-2 animate-floatUp text-5xl">⭐</span>}
            {/* hole */}
            <span className="absolute inset-x-1 bottom-0 h-9 rounded-[50%] bg-gradient-to-b from-amber-900 to-amber-700 shadow-inner" />
          </button>
        ))}
      </div>
    </div>
  );
}
