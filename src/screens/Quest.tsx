import { useState } from 'react';
import { useProfile } from '../lib/store';
import { GAMES } from '../lib/curriculum';
import type { GameId, Item, Unit } from '../lib/types';
import { GamePlay } from './GamePlay';
import { LearnCards } from './LearnScreen';
import { TopBar, XPBar } from '../components/ui';
import { MascotSays } from '../components/Mascot';
import { Chest } from '../components/Chest';
import { sfx } from '../lib/sounds';
import { speakHe } from '../lib/speech';
import { useNav } from '../lib/nav';

export type Step =
  | { type: 'learn'; unit: Unit }
  | { type: 'game'; game: GameId; pool: Item[]; unitId?: string; review?: boolean };

const stepEmoji = (s: Step) => (s.type === 'learn' ? '👀' : s.review ? '🔁' : GAMES[s.game].emoji);

/**
 * An adventure: a short path of games (and new words to meet) that ends with a treasure chest.
 * Used both for a station's adventure and for the daily adventure.
 */
export function Quest({
  title,
  emoji,
  steps,
  greeting,
  onComplete,
}: {
  title: string;
  emoji: string;
  steps: Step[];
  greeting: string;
  /** called once when the last step is done (before the chest) */
  onComplete?: () => void;
}) {
  const { p } = useProfile();
  const { back } = useNav();
  const [i, setI] = useState(-1);
  const [finished, setFinished] = useState(false);
  const [opened, setOpened] = useState(false);

  const next = () => {
    if (i + 1 < steps.length) setI(i + 1);
    else {
      onComplete?.();
      setFinished(true);
      sfx.win();
      speakHe('הגעת לתיבת האוצר! הקישי עליה כדי לפתוח');
    }
  };

  const Path = ({ current }: { current: number }) => (
    <div className="flex flex-wrap items-center justify-center gap-2" dir="rtl">
      {steps.map((s, k) => (
        <span key={k} className="flex items-center gap-2">
          <span
            className={`emoji grid h-16 w-16 place-items-center rounded-3xl text-4xl shadow sm:h-20 sm:w-20 sm:text-5xl ${
              k < current ? 'bg-emerald-200' : k === current ? 'animate-bob bg-amber-200 ring-4 ring-amber-400' : 'bg-white'
            }`}
          >
            {k < current ? '✅' : stepEmoji(s)}
          </span>
          <span className="text-2xl text-amber-400">•••</span>
        </span>
      ))}
      <span className={`emoji grid h-16 w-16 place-items-center rounded-3xl text-4xl shadow sm:h-20 sm:w-20 sm:text-5xl ${current >= steps.length ? 'animate-shake bg-amber-200' : 'bg-white'}`}>
        🎁
      </span>
    </div>
  );

  if (finished)
    return (
      <div className="min-h-full">
        <TopBar title={title} emoji={emoji} right={<XPBar xp={p.xp} compact />} />
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 pt-6 text-center">
          <MascotSays text={opened ? 'איזה אוצר! 🎉' : 'הגענו לאוצר!'} mood="cheer" size={120} />
          <Chest big onOpened={() => setOpened(true)} />
          {opened && (
            <button onClick={back} className="tap h-24 w-48 animate-pop rounded-full bg-emerald-400 text-5xl shadow-lg">
              ✔️
            </button>
          )}
        </div>
      </div>
    );

  if (i < 0)
    return (
      <div className="min-h-full">
        <TopBar title={title} emoji={emoji} right={<XPBar xp={p.xp} compact />} />
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 pt-6">
          <MascotSays text={greeting} mood="wave" size={130} />
          <Path current={-1} />
          <button
            onClick={() => {
              sfx.tap();
              setI(0);
            }}
            className="tap h-24 w-64 animate-glow rounded-full bg-gradient-to-l from-pink-400 to-violet-500 text-4xl font-bold text-white shadow-xl"
          >
            יוצאות! ▶️
          </button>
        </div>
      </div>
    );

  const step = steps[i];
  const stepTitle = `${title} ${i + 1}/${steps.length}`;
  if (step.type === 'learn')
    return (
      <div className="min-h-full pb-8">
        <TopBar title={stepTitle} emoji="👀" right={<XPBar xp={p.xp} compact />} />
        <LearnCards key={i} unit={step.unit} onDone={next} />
      </div>
    );
  return (
    <GamePlay
      key={i}
      game={step.game}
      pool={step.pool}
      unitId={step.unitId}
      title={step.review ? `${stepTitle} · חזרה` : stepTitle}
      inQuest
      onContinue={next}
    />
  );
}
