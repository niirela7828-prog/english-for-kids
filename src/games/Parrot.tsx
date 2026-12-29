import { useEffect, useRef, useState } from 'react';
import { Picture, speakItem, type GameProps } from './common';
import { sfx } from '../lib/sounds';
import { speakHe } from '../lib/speech';

type Phase = 'listen' | 'say' | 'done';

/** התוכי המדבר – the parrot says the word, then it's her turn to say it out loud like a parrot. Practice only (doesn't open stations). */
export default function Parrot({ targets, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [phase, setPhase] = useState<Phase>('listen');
  const fallback = useRef<number>();
  const target = targets[q];

  const play = () => {
    setPhase('listen');
    clearTimeout(fallback.current);
    const turn = () => {
      clearTimeout(fallback.current);
      setPhase((p) => (p === 'listen' ? 'say' : p));
    };
    speakItem(target, { queue: true, onEnd: () => window.setTimeout(turn, 300) });
    fallback.current = window.setTimeout(turn, 5000); // no voice / no onend – don't get stuck
  };

  useEffect(() => {
    const t = setTimeout(play, 350);
    return () => {
      clearTimeout(t);
      clearTimeout(fallback.current);
    };
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase === 'say') speakHe('עכשיו את!', { queue: true });
  }, [phase]);

  const said = () => {
    if (phase !== 'say') return;
    setPhase('done');
    sfx.pop();
    report(q, true);
    speakHe('כל הכבוד!', { queue: true });
    const last = q + 1 >= targets.length;
    setTimeout(() => (last ? onDone() : setQ(q + 1)), last ? 1600 : 1300);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full max-w-xl items-end justify-center gap-4">
        <span className={`emoji text-7xl sm:text-8xl ${phase === 'listen' ? 'animate-bob' : ''}`}>🦜</span>
        <div className={`card relative flex min-h-[11rem] flex-1 flex-col items-center justify-center gap-1 px-4 py-4 ${phase === 'done' ? 'ring-4 ring-emerald-400' : ''}`}>
          <Picture item={target} className={target.kind === 'letter' ? 'text-7xl' : 'text-7xl sm:text-8xl'} />
          <span dir="auto" lang={target.lang ?? 'en'} className="en text-center text-3xl text-slate-700">
            {target.kind === 'letter' ? '' : target.en}
          </span>
        </div>
      </div>
      {phase === 'say' ? (
        <div className="flex flex-col items-center gap-3">
          <p className="animate-pop text-3xl font-bold text-pink-600">🎤 עכשיו את! תגידי בקול</p>
          <span className="emoji animate-bounce text-6xl">🗣️</span>
        </div>
      ) : (
        <p className="text-3xl font-bold text-violet-700">{phase === 'done' ? '🎉 כמו תוכי אמיתי!' : '👂 הקשיבי לתוכי…'}</p>
      )}
      <div className="flex gap-4">
        <button
          aria-label="לשמוע שוב"
          onClick={() => phase !== 'done' && play()}
          className="tap grid h-20 w-20 place-items-center rounded-full bg-violet-500 text-4xl text-white shadow-lg"
        >
          🔁
        </button>
        <button
          aria-label="אמרתי"
          onClick={said}
          disabled={phase !== 'say'}
          className={`tap flex h-20 items-center gap-2 rounded-full px-8 text-3xl font-bold text-white shadow-lg transition ${
            phase === 'say' ? 'animate-glow bg-emerald-500' : 'bg-slate-300'
          }`}
        >
          ✅ אמרתי!
        </button>
      </div>
    </div>
  );
}
