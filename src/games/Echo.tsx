import { useEffect, useMemo, useState } from 'react';
import { distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

/** שמעי וזכרי – hear 2–3 words in a row, tap the pictures in the same order. */
export default function Echo({ pool, targets, level, easy, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [pos, setPos] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const len = easy || level <= 2 ? 2 : 3;
  const { seq, options } = useMemo(() => {
    const target = targets[q];
    const others = distractors(pool, target, len - 1 + (level <= 1 ? 1 : 2));
    const seq = [target, ...others.slice(0, len - 1)];
    return { seq, options: shuffle([...seq, ...others.slice(len - 1)]) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const playAll = (queue = false) => seq.forEach((it, i) => speakItem(it, { queue: queue || i > 0 }));
  useEffect(() => {
    const t = setTimeout(() => playAll(true), 400);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (id: string) => {
    if (pos >= seq.length || seq.slice(0, pos).some((s) => s.id === id)) return;
    if (id === seq[pos].id) {
      sfx.tap();
      speakItem(seq[pos]);
      const next = pos + 1;
      setPos(next);
      if (next >= seq.length) {
        report(q, true);
        setTimeout(() => {
          if (q + 1 >= targets.length) onDone();
          else {
            setQ(q + 1);
            setPos(0);
          }
        }, 1300);
      }
    } else {
      setWrong(id);
      setTimeout(() => setWrong(null), 500);
      report(q, false);
      speakItem(seq[pos], { queue: true }); // which one comes now
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <PlayButtons text={seq.map(sayText).join(', ')} he={seq.map(heText).filter(Boolean).join(', ') || undefined} />
      {/* the train of answers */}
      <div className="flex items-end gap-3" dir="ltr">
        <span className="emoji text-5xl sm:text-6xl">🚂</span>
        {seq.map((it, i) => (
          <span
            key={i}
            className={`grid h-20 w-20 place-items-center rounded-3xl border-4 border-dashed sm:h-24 sm:w-24 ${
              i < pos ? 'border-emerald-400 bg-emerald-50' : i === pos ? 'border-violet-400 bg-white' : 'border-violet-200 bg-white/60'
            }`}
          >
            {i < pos ? <Picture item={it} className={it.kind === 'letter' ? 'text-4xl' : 'text-6xl'} /> : <span className="text-3xl font-bold text-violet-300">{i + 1}</span>}
          </span>
        ))}
      </div>
      <div className={`grid w-full max-w-2xl gap-4 ${options.length <= 3 ? 'grid-cols-3' : options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-5'}`}>
        {options.map((it) => {
          const used = seq.slice(0, pos).some((s) => s.id === it.id);
          return (
            <button
              key={it.id}
              onClick={() => tap(it.id)}
              className={`tap card grid aspect-square place-items-center ${used ? 'opacity-30' : ''} ${wrong === it.id ? 'animate-wiggle' : ''}`}
            >
              <Picture item={it} className={it.kind === 'letter' ? 'text-5xl' : 'text-6xl sm:text-7xl'} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
