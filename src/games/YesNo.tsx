import { useEffect, useMemo, useState } from 'react';
import { distractors, Picture, sayText, speakItem, type GameProps, heText } from './common';
import { PlayButtons } from '../components/Speak';

/** נכון או לא? – a picture and a spoken word: is that its name? 👍 / 👎 */
export default function YesNo({ pool, targets, report, onDone }: GameProps) {
  const [q, setQ] = useState(0);
  const [wrong, setWrong] = useState<boolean | null>(null);
  const [solved, setSolved] = useState(false);
  const target = targets[q];
  // about half the time the voice says the name of a different picture
  const spoken = useMemo(() => {
    const other = distractors(pool, target, 1)[0];
    return !other || Math.random() < 0.5 ? target : other;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const isMatch = spoken.id === target.id;

  useEffect(() => {
    const t = setTimeout(() => speakItem(spoken, { queue: true }), 350);
    return () => clearTimeout(t);
  }, [spoken]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (yes: boolean) => {
    if (solved) return;
    if (yes === isMatch) {
      setSolved(true);
      report(q, true);
      // "no" was right: now hear the real name of the picture
      speakItem(target, { queue: true });
      setTimeout(() => {
        if (q + 1 >= targets.length) onDone();
        else {
          setQ(q + 1);
          setWrong(null);
          setSolved(false);
        }
      }, isMatch ? 1400 : 2000);
    } else {
      setWrong(yes);
      report(q, false);
      speakItem(spoken, { queue: true });
    }
  };

  const btn = (yes: boolean) => {
    const right = yes === isMatch;
    return (
      <button
        key={String(yes)}
        aria-label={yes ? 'נכון' : 'לא נכון'}
        onClick={() => answer(yes)}
        className={`tap grid h-28 w-36 place-items-center rounded-[2rem] text-7xl shadow-lg sm:w-44 ${
          yes ? 'bg-emerald-400' : 'bg-rose-400'
        } ${wrong === yes ? 'animate-wiggle opacity-50' : ''} ${solved && right ? 'ring-8 ring-amber-300' : ''} ${
          wrong !== null && !solved && right ? 'animate-glow' : ''
        }`}
      >
        <span className="emoji">{yes ? '👍' : '👎'}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className={`card relative grid h-60 w-full max-w-md place-items-center p-4 ${solved ? 'bg-emerald-50' : ''}`}>
        <Picture item={target} className={target.kind === 'letter' ? 'text-[7rem]' : 'text-[8.5rem]'} />
        {solved && <span className="emoji absolute -top-4 left-4 animate-pop text-6xl">{isMatch ? '✅' : '💡'}</span>}
      </div>
      <PlayButtons text={sayText(spoken)} he={heText(spoken)} />
      <div className="flex gap-6" dir="ltr">
        {btn(true)}
        {btn(false)}
      </div>
    </div>
  );
}
