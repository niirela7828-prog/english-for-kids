import { useEffect, useMemo, useRef, useState } from 'react';
import { distractors, Picture, speakItem, type GameProps } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { speakHe } from '../lib/speech';

type Phase = 'show' | 'close' | 'shuffle' | 'ask' | 'solved';

/** קופסאות הפתעה – the pictures hide in gift boxes, the boxes swap places, and she finds the one she hears. */
export default function Boxes({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [phase, setPhase] = useState<Phase>('show');
  const [peek, setPeek] = useState<string | null>(null);
  const missed = useRef(false);
  const target = targets[q];
  const n = level <= 1 ? 2 : 3;
  const items = useMemo(
    () => shuffle([target, ...distractors(pool, target, n - 1)]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q],
  );
  // slot[i] = where item i stands now
  const [slots, setSlots] = useState<number[]>([]);

  useEffect(() => {
    setSlots(items.map((_, i) => i));
    setPhase('show');
    setPeek(null);
    missed.current = false;
    const timers: number[] = [];
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    at(300, () => items.forEach((it) => speakItem(it, { queue: true })));
    const look = 1200 + items.length * 2200;
    at(look, () => {
      setPhase('close');
      sfx.tap();
    });
    // three swaps, slow enough to follow with the eyes
    const swaps = level <= 1 ? 2 : 3;
    for (let s = 0; s < swaps; s++)
      at(look + 900 + s * 900, () => {
        setPhase('shuffle');
        setSlots((cur) => {
          const a = Math.floor(Math.random() * cur.length);
          const b = (a + 1 + Math.floor(Math.random() * (cur.length - 1))) % cur.length;
          const next = [...cur];
          const ia = next.indexOf(a);
          const ib = next.indexOf(b);
          next[ia] = b;
          next[ib] = a;
          return next;
        });
      });
    at(look + 900 + swaps * 900 + 400, () => {
      setPhase('ask');
      speakHe('איפה מסתתר', { queue: true });
      speakItem(target, { queue: true });
    });
    return () => timers.forEach(clearTimeout);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (it: (typeof items)[number]) => {
    if (phase !== 'ask' || peek) return;
    if (it.id === target.id) {
      setPhase('solved');
      sfx.pop();
      report(q, true);
      speakItem(target, { queue: true });
      const last = q + 1 >= targets.length;
      setTimeout(() => (last ? onDone() : setQ(q + 1)), last ? 2000 : 1700);
    } else {
      report(q, false);
      missed.current = true;
      setPeek(it.id); // a quick peek at what is really inside
      speakItem(it);
      setTimeout(() => {
        setPeek(null);
        speakHe('לא כאן. איפה', { queue: true });
        speakItem(target, { queue: true });
      }, 1800);
    }
  };

  const open = (id: string) => phase === 'show' || (phase === 'solved' && id === target.id) || peek === id;
  const w = 100 / items.length;
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-center text-2xl font-bold text-violet-700">
        {phase === 'show' ? '👀 הסתכלי והקשיבי' : phase === 'ask' ? `🎁 איפה ${target.he}?` : phase === 'solved' ? '🎉 מצאת!' : '🌀 הקופסאות מתערבבות…'}
      </p>
      <div className="relative h-52 w-full max-w-xl sm:h-60">
        {items.map((it, i) => (
          <button
            key={it.id}
            data-id={it.id}
            data-box={open(it.id) ? 'open' : 'closed'}
            onClick={() => choose(it)}
            className="tap absolute top-0 flex h-full flex-col items-center justify-end p-2 transition-all duration-700 ease-in-out"
            style={{ right: `${(slots[i] ?? i) * w}%`, width: `${w}%` }}
          >
            <span className={`emoji mb-1 transition-all duration-500 ${open(it.id) ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
              <Picture item={it} className={it.kind === 'letter' ? 'text-5xl' : 'text-6xl sm:text-7xl'} />
            </span>
            <span
              className={`relative grid h-24 w-full max-w-[9rem] place-items-center rounded-2xl bg-gradient-to-b text-5xl shadow-lg sm:h-28 from-pink-400 to-rose-500 ${
                phase === 'ask' && !peek ? 'animate-bob' : ''
              } ${phase === 'solved' && it.id === target.id ? 'ring-4 ring-emerald-400' : ''}`}
            >
              <span className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 bg-yellow-200/80" />
              <span className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-yellow-200/80" />
              <span
                className={`emoji absolute -top-7 transition-transform duration-500 ${open(it.id) ? '-translate-y-6 -rotate-12' : ''}`}
              >
                🎀
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
