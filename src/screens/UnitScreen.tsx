import { useProfile } from '../lib/store';
import { useNav } from '../lib/nav';
import { GAMES, getUnit } from '../lib/curriculum';
import { Stars, TopBar, XPBar } from '../components/ui';
import { SpeakHeButton } from '../components/Speak';
import { Mascot } from '../components/Mascot';
import { sfx } from '../lib/sounds';
import { PASS_STARS, unitBest } from '../lib/progress';

export function UnitScreen({ unitId }: { unitId: string }) {
  const { p } = useProfile();
  const { go } = useNav();
  const u = getUnit(unitId);
  const learned = p.learned[u.id];
  return (
    <div className="min-h-full pb-8">
      <TopBar title={u.title} emoji={u.emoji} right={<XPBar xp={p.xp} compact />} />
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-3">
        <button
          onClick={() => {
            sfx.tap();
            go({ name: 'quest', unitId });
          }}
          className="tap flex animate-glow items-center justify-center gap-3 rounded-[2.5rem] bg-gradient-to-l from-pink-400 via-violet-400 to-sky-400 p-4 text-white shadow-xl"
        >
          <Mascot mood="wave" size={90} className="shrink-0" />
          <span className="flex flex-col items-start">
            <span className="text-4xl font-bold drop-shadow sm:text-5xl">יוצאות להרפתקה!</span>
            <span className="text-2xl">🎮 🎮 🎮 ← 🎁</span>
          </span>
          <span className="text-6xl">▶️</span>
        </button>
        <button
          onClick={() => {
            sfx.tap();
            go({ name: 'learn', unitId });
          }}
          className="tap flex items-center justify-center gap-3 rounded-[2rem] bg-white p-3 text-2xl font-bold text-violet-900 shadow"
        >
          <span className="emoji text-4xl">{u.story ? '📖' : '👀'}</span> {u.story ? 'הסיפור' : 'מכירים את החברים החדשים'}
          {learned && <span>✅</span>}
        </button>
        <h2 className="mt-2 flex items-center justify-center gap-2 text-2xl font-bold text-violet-900">
          <span className="emoji text-3xl">🕹️</span> ארקייד
          <SpeakHeButton text="ארקייד. בחרי משחק אחד" className="!h-12 !w-12 !text-2xl" />
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {u.games.map((g) => {
            const meta = GAMES[g];
            const stars = p.stars[u.id]?.[g] ?? 0;
            return (
              <div key={g} className="relative">
                <button
                  onClick={() => {
                    sfx.tap();
                    go({ name: 'game', unitId, game: g });
                  }}
                  className="tap card flex w-full flex-col items-center gap-1 p-4"
                >
                  <span className="emoji text-6xl">{meta.emoji}</span>
                  <span className="text-2xl font-bold text-violet-900">{meta.title}</span>
                  <Stars n={stars} size="text-2xl" />
                </button>
                <SpeakHeButton text={meta.title} className="absolute -left-2 -top-2 !h-12 !w-12 !text-2xl" />
              </div>
            );
          })}
        </div>
        {unitBest(p, u) < PASS_STARS && (
          <p className="text-center text-xl text-slate-500">⭐⭐ = התחנה הבאה נפתחת</p>
        )}
      </div>
    </div>
  );
}
