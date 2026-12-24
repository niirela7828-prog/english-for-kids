import { useState } from 'react';
import { useProfile } from '../lib/store';
import { OUTFITS, newBadges, type Outfit } from '../lib/rewards';
import type { OutfitSlot } from '../lib/types';
import { Coins, Modal, TopBar } from '../components/ui';
import { Mascot } from '../components/Mascot';
import { Instruction } from '../components/Speak';
import { sfx } from '../lib/sounds';
import { speakHe } from '../lib/speech';
import { confetti } from '../components/Confetti';

const SLOTS: { slot: OutfitSlot; emoji: string; title: string }[] = [
  { slot: 'head', emoji: '🎩', title: 'על הראש' },
  { slot: 'face', emoji: '🕶️', title: 'על העיניים' },
  { slot: 'hand', emoji: '🎈', title: 'ביד' },
];

/** פופו's wardrobe: buy items with coins and dress Pufu up. */
export function Wardrobe() {
  const { p, update } = useProfile();
  const [buying, setBuying] = useState<Outfit | null>(null);
  const [dance, setDance] = useState(0);

  const wear = (o: Outfit) => {
    sfx.tap();
    const on = p.wearing[o.slot] === o.id;
    const next = { ...p, wearing: { ...p.wearing, [o.slot]: on ? undefined : o.id } };
    const earned = newBadges(next);
    update((prof) => ({
      ...prof,
      wearing: { ...prof.wearing, [o.slot]: on ? undefined : o.id },
      badges: [...new Set([...prof.badges, ...earned.map((b) => b.id)])],
    }));
    if (!on) {
      setDance((d) => d + 1);
      speakHe('איזה יופי! תודה!');
    }
  };

  const buy = (o: Outfit) => {
    update((prof) => ({ ...prof, coins: prof.coins - o.price, outfits: [...prof.outfits, o.id], wearing: { ...prof.wearing, [o.slot]: o.id } }));
    sfx.coin();
    confetti(false);
    setDance((d) => d + 1);
    speakHe('יש! פופו מתלבש!');
    setBuying(null);
  };

  return (
    <div className="min-h-full pb-8">
      <TopBar title="הבית של פופו" emoji="🏡" right={<Coins n={p.coins} />} />
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-3">
        <Instruction text="הלבישי את פופו! הקישי על בגד כדי ללבוש או להוריד" />
        <div className="mx-auto grid h-56 w-56 place-items-center rounded-full bg-gradient-to-b from-pink-100 to-violet-200 shadow-inner">
          <Mascot key={dance} mood={dance ? 'cheer' : 'happy'} size={170} className={dance ? 'animate-dance' : 'animate-bob'} />
        </div>
        {SLOTS.map(({ slot, emoji, title }) => (
          <section key={slot}>
            <h2 className="mb-2 text-2xl font-bold text-violet-900">
              <span className="emoji">{emoji}</span> {title}
            </h2>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {OUTFITS.filter((o) => o.slot === slot).map((o) => {
                const owned = p.outfits.includes(o.id);
                const worn = p.wearing[o.slot] === o.id;
                return (
                  <button
                    key={o.id}
                    onClick={() => (owned ? wear(o) : (sfx.tap(), setBuying(o)))}
                    className={`tap flex aspect-square flex-col items-center justify-center rounded-3xl shadow ${
                      worn ? 'bg-emerald-100 ring-4 ring-emerald-400' : owned ? 'bg-white' : 'border-4 border-dashed border-violet-200 bg-violet-50'
                    }`}
                  >
                    <span className={`emoji text-5xl ${owned ? '' : 'opacity-50'}`}>{o.emoji}</span>
                    {!owned && <span className="text-lg font-bold text-amber-600">🪙{o.price}</span>}
                    {worn && <span className="text-sm font-bold text-emerald-600">לובש ✓</span>}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      {buying && (
        <Modal onClose={() => setBuying(null)}>
          <Mascot size={110} className="mx-auto" wearing={{ ...p.wearing, [buying.slot]: buying.id }} />
          <p className="my-3 text-3xl font-bold text-amber-600">🪙 {buying.price}</p>
          {p.coins >= buying.price ? (
            <div className="flex justify-center gap-4">
              <button onClick={() => setBuying(null)} className="tap h-20 w-20 rounded-full bg-slate-200 text-4xl">
                ✖️
              </button>
              <button onClick={() => buy(buying)} className="tap h-20 w-32 rounded-full bg-emerald-400 text-4xl shadow-lg">
                ✔️
              </button>
            </div>
          ) : (
            <>
              <p className="mb-3 text-2xl text-slate-600">צריך עוד {buying.price - p.coins} מטבעות. בואי נשחק ונרוויח! 🎮</p>
              <button onClick={() => setBuying(null)} className="tap h-20 w-32 rounded-full bg-violet-300 text-4xl">
                👍
              </button>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
