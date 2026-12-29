import { useEffect, useMemo, useState } from 'react';
import { choicesFor, distractors, sayText, speakItem, type GameProps, heText } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

/** הצל הנכון – the pictures are dark shadows; hear the word and find its shadow, which then lights up in color. */
export default function Shadow({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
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
      const last = q + 1 >= targets.length;
      setTimeout(() => {
        if (last) onDone();
        else {
          setQ(q + 1);
          setWrong([]);
          setSolved(false);
        }
      }, 1600);
    } else {
      setWrong((w) => [...w, id]);
      report(q, false);
      speakItem(target, { queue: true });
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <PlayButtons text={sayText(target)} he={heText(target)} big />
      <div className={`grid w-full max-w-2xl gap-4 ${options.length <= 2 ? 'grid-cols-2' : options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {options.map((it) => {
          const lit = (solved && it.id === target.id) || wrong.includes(it.id);
          return (
            <button
              key={it.id}
              data-id={it.id}
              onClick={() => choose(it.id)}
              className={`tap card grid h-36 place-items-center bg-gradient-to-b from-amber-50 to-orange-100 sm:h-44 ${
                solved && it.id === target.id ? 'ring-4 ring-emerald-400' : ''
              } ${wrong.includes(it.id) ? 'animate-wiggle opacity-50' : ''} ${!solved && wrong.length > 0 && it.id === target.id ? 'animate-glow' : ''}`}
            >
              <span
                className={`emoji text-7xl transition-all duration-700 sm:text-8xl ${lit ? '' : 'opacity-80 [filter:brightness(0)]'} ${
                  solved && it.id === target.id ? 'animate-pop' : ''
                }`}
              >
                {it.emoji}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
