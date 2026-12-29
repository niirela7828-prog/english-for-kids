import { useEffect, useMemo, useState } from 'react';
import { choicesFor, distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import { pick, shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

const HIDDEN = ['🦄', '🐳', '🏰', '🚀', '🦁', '🌈', '🎠', '🐬', '🦋', '🎡', '🐼', '🦒', '🎂', '🧸'];
const TILE_COLORS = ['bg-pink-400', 'bg-violet-400', 'bg-sky-400', 'bg-amber-400', 'bg-emerald-400', 'bg-orange-400'];

/** התמונה המסתתרת – every right answer lifts a tile off a hidden picture. */
export default function Reveal({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [open, setOpen] = useState<number[]>([]);
  const hidden = useMemo(() => pick(HIDDEN), []);
  const order = useMemo(() => shuffle(targets.map((_, i) => i)), [targets]);
  const target = targets[q];
  const options = useMemo(
    () => shuffle([target, ...distractors(pool, target, choicesFor(level) - 1)]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q],
  );

  useEffect(() => {
    const t = setTimeout(() => speakItem(target, { queue: true }), 350);
    return () => clearTimeout(t);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id: string) => {
    if (solved || wrong.includes(id)) return;
    if (id === target.id) {
      setSolved(true);
      sfx.pop();
      report(q, true);
      speakItem(target, { queue: true });
      setOpen((o) => [...o, order[q]]);
      const last = q + 1 >= targets.length;
      setTimeout(() => {
        if (last) onDone();
        else {
          setQ(q + 1);
          setWrong([]);
          setSolved(false);
        }
      }, last ? 2200 : 1300);
    } else {
      setWrong((w) => [...w, id]);
      report(q, false);
      speakItem(target, { queue: true });
    }
  };

  const cols = targets.length <= 4 ? 'grid-cols-2' : 'grid-cols-3';
  const all = open.length >= targets.length;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative aspect-[3/2] w-full max-w-sm overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-100 to-amber-50 shadow-inner">
        <span className={`emoji absolute inset-0 grid place-items-center text-[8rem] ${all ? 'animate-pop' : ''}`}>{hidden}</span>
        <div className={`absolute inset-0 grid ${cols}`}>
          {targets.map((_, i) => (
            <span
              key={i}
              className={`m-0.5 grid place-items-center rounded-xl text-3xl font-bold text-white/80 transition-all duration-500 ${TILE_COLORS[i % TILE_COLORS.length]} ${
                open.includes(i) ? 'scale-0 opacity-0' : ''
              }`}
            >
              ?
            </span>
          ))}
        </div>
      </div>
      <PlayButtons text={sayText(target)} he={heText(target)} />
      <div className={`grid w-full max-w-2xl gap-4 ${options.length <= 2 ? 'grid-cols-2' : options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {options.map((it) => (
          <button
            key={it.id}
            onClick={() => choose(it.id)}
            className={`tap card grid h-32 place-items-center ${solved && it.id === target.id ? 'bg-emerald-100 ring-4 ring-emerald-400' : ''} ${
              wrong.includes(it.id) ? 'animate-wiggle opacity-40' : ''
            } ${!solved && wrong.length > 0 && it.id === target.id ? 'animate-glow' : ''}`}
          >
            <Picture item={it} className={it.kind === 'letter' ? 'text-5xl' : 'text-6xl sm:text-7xl'} />
          </button>
        ))}
      </div>
    </div>
  );
}
