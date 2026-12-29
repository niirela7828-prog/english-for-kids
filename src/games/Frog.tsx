import { useEffect, useMemo, useRef, useState } from 'react';
import { choicesFor, distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';
import { PlayButtons } from '../components/Speak';

/** הצפרדע הקופצת – the pictures float on lily pads; the frog jumps onto the one she hears and crosses the river. */
export default function Frog({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [jump, setJump] = useState<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const target = targets[q];
  const options = useMemo(
    () => shuffle([target, ...distractors(pool, target, Math.min(3, choicesFor(level)) - 1)]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q],
  );

  useEffect(() => {
    const t = setTimeout(() => speakItem(target, { queue: true }), 350);
    return () => clearTimeout(t);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id: string, el: HTMLElement) => {
    if (solved || wrong.includes(id)) return;
    if (id === target.id) {
      setSolved(true);
      sfx.pop();
      report(q, true);
      speakItem(target, { queue: true });
      // the frog leaps from the bank onto the pad
      const b = box.current!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setJump({ x: r.left + r.width / 2 - (b.left + b.width / 2), y: r.top + r.height / 2 - b.bottom + 40 });
      const last = q + 1 >= targets.length;
      setTimeout(() => {
        if (last) onDone();
        else {
          setJump(null);
          setQ(q + 1);
          setWrong([]);
          setSolved(false);
        }
      }, last ? 2000 : 1500);
    } else {
      setWrong((w) => [...w, id]);
      report(q, false);
      sfx.oops();
      speakItem(target, { queue: true });
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <PlayButtons text={sayText(target)} he={heText(target)} />
      {/* jumps so far, toward the island on the other bank */}
      <div className="flex items-center gap-1 text-2xl" dir="rtl">
        {targets.map((_, i) => (
          <span key={i} className={`emoji ${i < q + (solved ? 1 : 0) ? '' : 'opacity-25 grayscale'}`}>
            🪷
          </span>
        ))}
        <span className="emoji text-3xl">🏝️</span>
      </div>
      <div ref={box} className="relative w-full max-w-2xl overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-300 to-sky-500 px-4 pb-24 pt-6 shadow-inner">
        <span className="emoji pointer-events-none absolute left-4 top-3 text-3xl opacity-70">🌊</span>
        <span className="emoji pointer-events-none absolute right-6 top-24 text-2xl opacity-60">🐟</span>
        <div className={`grid gap-4 ${options.length <= 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {options.map((it, i) => (
            <button
              key={it.id}
              data-id={it.id}
              onClick={(e) => choose(it.id, e.currentTarget)}
              className={`tap mx-auto grid aspect-square w-full max-w-[10rem] place-items-center rounded-full border-b-8 border-green-700 bg-gradient-to-b from-green-300 to-green-500 shadow-lg ${
                i % 2 ? 'mt-6' : ''
              } ${solved && it.id === target.id ? 'ring-4 ring-yellow-300' : ''} ${wrong.includes(it.id) ? 'animate-wiggle opacity-50' : 'animate-bob'} ${
                !solved && wrong.length > 0 && it.id === target.id ? 'animate-glow' : ''
              }`}
            >
              <Picture item={it} className={it.kind === 'letter' ? 'text-5xl' : 'text-5xl sm:text-6xl'} />
            </button>
          ))}
        </div>
        {/* the bank and the frog */}
        <div className="absolute inset-x-0 bottom-0 h-16 rounded-t-[50%] bg-gradient-to-b from-lime-400 to-lime-600" />
        <span
          className="emoji absolute bottom-3 left-1/2 text-6xl transition-transform duration-700 ease-out"
          style={{ transform: jump ? `translate(calc(-50% + ${jump.x}px), ${jump.y}px) scale(0.8)` : 'translate(-50%, 0)' }}
        >
          🐸
        </span>
      </div>
    </div>
  );
}
