import { useEffect, useMemo, useState } from 'react';
import { distractors, Picture, speakItem, type GameProps } from './common';
import { shuffle } from '../lib/util';
import { sfx } from '../lib/sounds';

/** מה נעלם? – look and listen to a few pictures, the magic hat hides them, one disappears: which one? */
export default function Missing({ pool, targets, level, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [phase, setPhase] = useState<'show' | 'hat' | 'ask' | 'solved'>('show');
  const [wrong, setWrong] = useState<string[]>([]);
  const target = targets[q];
  const n = level <= 1 ? 3 : 4;
  const { board, options } = useMemo(() => {
    const board = shuffle([target, ...distractors(pool, target, n - 1)]);
    const onBoard = new Set(board.map((b) => b.emoji + b.en));
    const others = distractors(
      pool.filter((p) => !onBoard.has(p.emoji + p.en) || p.id === target.id),
      target,
      level <= 1 ? 1 : 2,
    );
    return { board, options: shuffle([target, ...others]) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  // too few other pictures in this station: choose among the ones that were on the board
  const choices = options.length >= 2 ? options : shuffle(board);

  useEffect(() => {
    setPhase('show');
    setWrong([]);
    board.forEach((it, i) => speakItem(it, { queue: i > 0 }));
    const t1 = setTimeout(() => setPhase('hat'), 1200 + board.length * 1300);
    const t2 = setTimeout(() => setPhase('ask'), 2500 + board.length * 1300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (id: string) => {
    if (phase !== 'ask' || wrong.includes(id)) return;
    if (id === target.id) {
      setPhase('solved');
      sfx.pop();
      report(q, true);
      speakItem(target);
      setTimeout(() => {
        if (q + 1 >= targets.length) onDone();
        else setQ(q + 1);
      }, 1600);
    } else {
      setWrong((w) => [...w, id]);
      report(q, false);
      speakItem(target, { queue: true });
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative w-full max-w-2xl">
        <div className={`grid gap-3 ${board.length <= 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
          {board.map((it) => {
            const gone = it.id === target.id && (phase === 'ask' || phase === 'hat');
            return (
              <button
                key={it.id}
                onClick={() => phase === 'show' && speakItem(it)}
                className={`card grid aspect-square place-items-center ${it.id === target.id && phase === 'solved' ? 'bg-emerald-50 ring-4 ring-emerald-400' : ''} ${
                  gone ? 'border-4 border-dashed border-violet-300 bg-violet-50' : ''
                } ${it.id === target.id && wrong.length > 0 && phase === 'ask' ? 'animate-glow' : ''}`}
              >
                {gone ? <span className="text-6xl font-bold text-violet-300">?</span> : <Picture item={it} className={it.kind === 'letter' ? 'text-5xl' : 'text-6xl sm:text-7xl'} />}
              </button>
            );
          })}
        </div>
        {phase === 'hat' && (
          <div className="absolute inset-0 grid animate-pop place-items-center rounded-[2rem] bg-violet-500/90">
            <span className="emoji text-[7rem]">🎩✨</span>
          </div>
        )}
      </div>
      {phase === 'show' && <span className="emoji animate-pop text-6xl">👀</span>}
      {(phase === 'ask' || phase === 'solved') && (
        <div className="flex flex-col items-center gap-3">
          <span className="emoji text-5xl">🎩❓</span>
          <div className="flex gap-4">
            {choices.map((it) => (
              <button
                key={it.id}
                onClick={() => pick(it.id)}
                className={`tap card grid h-28 w-28 place-items-center sm:h-32 sm:w-32 ${wrong.includes(it.id) ? 'animate-wiggle opacity-40' : ''} ${
                  phase === 'solved' && it.id === target.id ? 'opacity-0' : ''
                }`}
              >
                <Picture item={it} className={it.kind === 'letter' ? 'text-5xl' : 'text-6xl'} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
