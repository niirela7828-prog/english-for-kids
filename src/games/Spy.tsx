import { useEffect, useMemo, useState } from 'react';
import { Picture, sayText, speakItem, type GameProps, heText } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';
import type { Item } from '../lib/types';

/** אני מחפשת… – a big scene full of pictures; hear a word and find it in the picture. */
export default function Spy({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [found, setFound] = useState<string[]>([]);
  const target = targets[q];
  // one scene for the whole game: every asked item, plus a few more to search among
  const scene = useMemo(() => {
    const max = level <= 1 ? 5 : level === 2 ? 7 : 9;
    const seen = new Set<string>();
    const out: Item[] = [];
    for (const it of [...targets, ...shuffle(pool)]) {
      if (seen.has(it.emoji + it.en) || (out.length >= max && !targets.includes(it))) continue;
      seen.add(it.emoji + it.en);
      out.push(it);
    }
    const cells = shuffle(Array.from({ length: 12 }, (_, i) => i));
    return shuffle(out).map((it, i) => {
      const c = cells[i % 12];
      return {
        it,
        x: 4 + (c % 4) * 24 + Math.random() * 6,
        y: 3 + Math.floor(c / 4) * 30 + Math.random() * 6,
        rot: Math.round(Math.random() * 30 - 15),
        big: Math.random() < 0.5,
      };
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(() => speakItem(target, { queue: true }), 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (it: Item) => {
    if (solved || wrong.includes(it.id)) return;
    if (it.id === target.id || (it.en === target.en && it.emoji === target.emoji)) {
      setSolved(true);
      sfx.pop();
      report(q, true);
      setFound((f) => [...f, it.id]);
      speakItem(target, { queue: true });
      const last = q + 1 >= targets.length;
      setTimeout(() => {
        if (last) onDone();
        else {
          setQ(q + 1);
          setWrong([]);
          setSolved(false);
        }
      }, last ? 1800 : 1400);
    } else {
      setWrong((w) => [...w, it.id]);
      report(q, false);
      speakItem(it); // say what she tapped, then what we are looking for
      speakItem(target, { queue: true });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <PlayButtons text={sayText(target)} he={heText(target)} />
      <div className="relative h-[52vh] max-h-[34rem] min-h-[18rem] w-full max-w-3xl overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-200 via-emerald-100 to-lime-200 shadow-inner">
        <span className="emoji pointer-events-none absolute right-3 top-2 text-4xl opacity-60">☀️</span>
        {scene.map(({ it, x, y, rot, big }) => {
          const isTarget = it.id === target.id;
          return (
            <button
              key={it.id}
              data-id={it.id}
              onClick={() => choose(it)}
              className={`tap absolute grid place-items-center rounded-full transition-all duration-300 ${
                solved && isTarget ? 'z-10 scale-125 bg-white/80 ring-4 ring-emerald-400' : ''
              } ${wrong.includes(it.id) ? 'animate-wiggle opacity-50' : ''} ${!solved && wrong.length > 1 && isTarget ? 'animate-glow' : ''}`}
              style={{ left: `${x}%`, top: `${y}%`, transform: `rotate(${rot}deg)` }}
            >
              <Picture item={it} className={it.kind === 'letter' ? (big ? 'text-6xl' : 'text-5xl') : big ? 'text-6xl sm:text-7xl' : 'text-5xl sm:text-6xl'} />
              {found.includes(it.id) && !(solved && isTarget) && <span className="absolute -right-1 -top-1 text-xl">✅</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
