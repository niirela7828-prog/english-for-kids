import { useEffect, useMemo, useState } from 'react';
import { choicesFor, distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

/** המפלצת הרעבה – a friendly monster asks for something; give it the right picture and it grows. */
export default function Feed({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [eating, setEating] = useState<string | null>(null);
  const [eaten, setEaten] = useState(0);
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

  const give = (id: string) => {
    if (eating || wrong.includes(id)) return;
    if (id === target.id) {
      setEating(id);
      sfx.pop();
      report(q, true);
      speakItem(target, { queue: true });
      setTimeout(() => {
        setEaten((n) => n + 1);
        setEating(null);
        setWrong([]);
        if (q + 1 >= targets.length) onDone();
        else setQ(q + 1);
      }, 1400);
    } else {
      setWrong((w) => [...w, id]);
      report(q, false);
      speakItem(target, { queue: true });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex h-56 w-full max-w-md items-end justify-center rounded-[2rem] bg-gradient-to-b from-emerald-100 to-lime-200">
        <span
          className={`emoji inline-block origin-bottom text-[8rem] leading-none transition-transform duration-500 ${eating ? 'animate-wiggle' : ''}`}
          style={{ transform: `scale(${1 + eaten * 0.07})` }}
        >
          🦖
        </span>
        {/* speech bubble: what it wants */}
        <span className="card absolute right-3 top-3 grid h-16 w-20 place-items-center text-4xl">
          <span className="emoji">{eating ? '😋' : '🍽️'}</span>
        </span>
        {eating && (
          <span className="absolute bottom-24 left-1/2 -translate-x-1/2 animate-eat">
            <Picture item={target} className={target.kind === 'letter' ? 'text-5xl' : 'text-6xl'} />
          </span>
        )}
        {eating && <span className="emoji absolute left-6 top-6 animate-floatUp text-5xl">❤️</span>}
      </div>
      <PlayButtons text={sayText(target)} he={heText(target)} />
      <div className={`grid w-full max-w-2xl gap-4 ${options.length <= 2 ? 'grid-cols-2' : options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {options.map((it) => (
          <button
            key={it.id}
            onClick={() => give(it.id)}
            className={`tap card grid h-32 place-items-center sm:h-36 ${eating === it.id ? 'opacity-0' : ''} ${
              wrong.includes(it.id) ? 'animate-wiggle opacity-40' : ''
            } ${!eating && wrong.length > 0 && it.id === target.id ? 'animate-glow' : ''}`}
          >
            <Picture item={it} className={it.kind === 'letter' ? 'text-6xl' : 'text-7xl'} />
          </button>
        ))}
      </div>
    </div>
  );
}
