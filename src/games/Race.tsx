import { useEffect, useMemo, useState } from 'react';
import { choicesFor, distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

/** מרוץ – every right answer drives her car one step closer to the finish flag. */
export default function Race({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [steps, setSteps] = useState(0);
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
      setSteps((s) => s + 1);
      const last = q + 1 >= targets.length;
      setTimeout(() => {
        if (last) onDone();
        else {
          setQ(q + 1);
          setWrong([]);
          setSolved(false);
        }
      }, last ? 2000 : 1300);
    } else {
      setWrong((w) => [...w, id]);
      report(q, false);
      speakItem(target, { queue: true });
    }
  };

  // the car drives from the right (start) to the flag on the left, as Hebrew reads
  const pct = (steps / targets.length) * 82;
  const long = target.en.includes(' ');
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-24 w-full max-w-2xl overflow-hidden rounded-3xl bg-gradient-to-b from-sky-100 to-emerald-200 shadow-inner">
        <div className="absolute inset-x-4 bottom-5 h-3 rounded-full bg-slate-400/60" />
        <div className="absolute inset-x-6 bottom-6 border-t-2 border-dashed border-white" />
        {targets.map((_, i) => (
          <span key={i} className="absolute bottom-3 h-7 w-1 rounded bg-white/70" style={{ right: `${6 + ((i + 1) / targets.length) * 82}%` }} />
        ))}
        <span className="emoji absolute bottom-6 left-2 text-5xl">🏁</span>
        <span
          className={`emoji absolute bottom-5 text-6xl transition-all duration-1000 ease-out ${steps >= targets.length ? 'animate-bounce' : ''}`}
          style={{ right: `${2 + pct}%`, transform: 'scaleX(1)' }}
        >
          🚗
        </span>
      </div>
      <PlayButtons text={sayText(target)} he={heText(target)} />
      <div className={`grid w-full max-w-2xl gap-4 ${options.length <= 2 ? 'grid-cols-2' : options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {options.map((it) => (
          <button
            key={it.id}
            data-id={it.id}
            onClick={() => choose(it.id)}
            className={`tap card grid h-32 place-items-center ${solved && it.id === target.id ? 'bg-emerald-100 ring-4 ring-emerald-400' : ''} ${
              wrong.includes(it.id) ? 'animate-wiggle opacity-40' : ''
            } ${!solved && wrong.length > 0 && it.id === target.id ? 'animate-glow' : ''}`}
          >
            <Picture item={it} className={it.kind === 'letter' ? 'text-5xl' : long ? 'text-6xl' : 'text-6xl sm:text-7xl'} />
          </button>
        ))}
      </div>
    </div>
  );
}
