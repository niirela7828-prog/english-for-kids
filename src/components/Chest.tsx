import { useState } from 'react';
import { sfx } from '../lib/sounds';
import { speakHe } from '../lib/speech';
import { confetti } from './Confetti';
import { useProfile } from '../lib/store';
import { applySurprise, rollSurprise, type Surprise } from '../lib/rewards';

const surpriseText = (s: Surprise) =>
  s.kind === 'coins' ? `${s.amount} מטבעות!` : s.kind === 'sticker' ? 'מדבקה חדשה לאלבום!' : 'בגד חדש לפופו!';

/** A treasure chest: tap to open and get a surprise. `extraCoins` are shown together with the surprise. */
export function Chest({ big = false, extraCoins = 0, onOpened }: { big?: boolean; extraCoins?: number; onOpened?: () => void }) {
  const { p, update } = useProfile();
  const [surprise, setSurprise] = useState<Surprise | null>(null);
  const [opening, setOpening] = useState(false);

  const open = () => {
    if (opening || surprise) return;
    setOpening(true);
    sfx.flip();
    setTimeout(() => {
      const s = rollSurprise(p, big);
      update((prof) => applySurprise(prof, s));
      setSurprise(s);
      sfx.coin();
      setTimeout(sfx.win, 200);
      confetti(true);
      speakHe(`וואו! ${surpriseText(s)}`);
      onOpened?.();
    }, 700);
  };

  const size = big ? 'text-[9rem]' : 'text-8xl';
  if (!surprise)
    return (
      <button aria-label="פתיחת התיבה" onClick={open} className="tap mx-auto flex flex-col items-center">
        <span className={`emoji ${size} ${opening ? 'animate-wiggle' : 'animate-shake'}`}>🎁</span>
        <span className="mt-1 text-2xl font-bold text-violet-700">הקישי לפתוח! 👆</span>
      </button>
    );

  return (
    <div className="flex animate-pop flex-col items-center gap-1">
      <span className={`emoji ${size}`}>
        {surprise.kind === 'coins' ? '🪙' : surprise.kind === 'sticker' ? surprise.sticker.emoji : surprise.outfit.emoji}
      </span>
      <span className="text-2xl font-bold text-amber-600">{surpriseText(surprise)}</span>
      {extraCoins > 0 && <span className="text-xl font-bold text-amber-500">+ 🪙 {extraCoins}</span>}
    </div>
  );
}
