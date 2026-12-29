import { useProfile } from '../lib/store';
import { useNav } from '../lib/nav';
import { stagesFor } from '../lib/curriculum';
import { hasArabicVoice, hasSpanishVoice, onVoicesChanged } from '../lib/speech';
import { useEffect, useState } from 'react';
import type { Lang } from '../lib/types';
import { frontierUnit, stageStars, stageUnlocked, stageComplete } from '../lib/progress';
import { Coins, XPBar } from '../components/ui';
import { Mascot, MascotSays } from '../components/Mascot';
import { SpeakHeButton } from '../components/Speak';
import { sfx } from '../lib/sounds';
import { speakHe } from '../lib/speech';
import { streak, todayKey } from '../lib/util';
import { APP_VERSION } from '../version';

// positions of the 5 stations along the winding path (percent of the map box)
const SPOTS = [
  { x: 24, y: 82 },
  { x: 72, y: 65 },
  { x: 28, y: 48 },
  { x: 72, y: 31 },
  { x: 30, y: 16 },
];
const PATH = 'M24 95 C 24 76, 72 80, 72 65 S 28 60, 28 48 S 72 43, 72 31 S 30 26, 30 12';

const LANGS: { id: Lang; label: string; icon: string; hello: string }[] = [
  { id: 'en', label: 'אנגלית', icon: 'Aa', hello: 'בואי נלמד אנגלית' },
  { id: 'ar', label: 'ערבית', icon: 'عـ', hello: 'בואי נלמד ערבית' },
  { id: 'es', label: 'ספרדית', icon: 'Ñ', hello: 'בואי נלמד ספרדית' },
];
const LANG_NAME: Record<Lang, string> = { en: 'אנגלית', ar: 'ערבית', es: 'ספרדית' };

export function MapScreen() {
  const { p, update } = useProfile();
  const { go } = useNav();
  const STAGES = stagesFor(p.lang);
  const spots = SPOTS;
  const path = PATH;
  const voiceFor = (l: Lang) => (l === 'ar' ? hasArabicVoice() : l === 'es' ? hasSpanishVoice() : true);
  const [hasVoice, setHasVoice] = useState(voiceFor(p.lang));
  useEffect(() => {
    setHasVoice(voiceFor(p.lang));
    return onVoicesChanged(() => setHasVoice(voiceFor(p.lang)));
  }, [p.lang]);
  const st = streak(p.days);
  const dailyDone = !!p.daily[todayKey()];

  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-3 px-3 pb-6 pt-3">
      {/* top bar */}
      <div className="flex items-center gap-2">
        <span className="emoji grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-4xl shadow sm:h-16 sm:w-16 sm:text-5xl">{p.avatar}</span>
        <span className="min-w-0 truncate text-2xl font-bold text-violet-900 sm:text-3xl">{p.name}</span>
        <span className="flex-1" />
        <span className="hidden sm:block">
          <XPBar xp={p.xp} />
        </span>
        <span className="sm:hidden">
          <XPBar xp={p.xp} compact />
        </span>
        {st > 0 && <span className="rounded-full bg-orange-100 px-3 py-1 text-2xl font-bold text-orange-600 shadow-sm">🔥 {st}</span>}
        <Coins n={p.coins} />
      </div>

      {/* which language – each keeps its own progress */}
      <div className="grid grid-cols-3 gap-1.5 rounded-[2rem] bg-white/70 p-1.5 shadow-inner">
        {LANGS.map((l) => (
          <button
            key={l.id}
            onClick={() => {
              if (p.lang === l.id) return;
              sfx.tap();
              speakHe(l.hello);
              update((prof) => ({ ...prof, lang: l.id }));
            }}
            className={`tap flex h-16 items-center justify-center gap-1.5 rounded-[1.6rem] text-xl font-bold sm:gap-2 sm:text-2xl ${
              p.lang === l.id ? 'bg-violet-500 text-white shadow-lg' : 'text-violet-700'
            }`}
          >
            <span className="en text-2xl sm:text-3xl" lang={l.id}>
              {l.icon}
            </span>{' '}
            {l.label}
          </button>
        ))}
      </div>
      {!hasVoice && (
        <p className="rounded-2xl bg-amber-100 p-3 text-center text-lg text-amber-800">
          🔇 לא נמצא קול {LANG_NAME[p.lang]} במכשיר. אפשר להוסיף אותו בהגדרות המכשיר – ההסבר באזור ההורים.
        </p>
      )}

      {/* daily lesson */}
      <button
        onClick={() => {
          sfx.tap();
          go({ name: 'daily' });
        }}
        className="tap flex items-center gap-3 rounded-[2rem] bg-gradient-to-l from-amber-300 to-pink-300 p-3 shadow-lg"
      >
        <MascotSays mood={dailyDone ? 'cheer' : 'wave'} size={70} />
        <span className="flex-1 text-right text-3xl font-bold text-violet-900">
          הרפתקת היום {dailyDone ? '✅' : '☀️'}
        </span>
        <span className="text-5xl">▶️</span>
      </button>

      {/* adventure map */}
      <div className="relative w-full overflow-hidden rounded-[2.5rem] bg-gradient-to-b from-sky-200 via-emerald-100 to-lime-200 shadow-inner" style={{ aspectRatio: 'var(--map-ratio)', maxHeight: 'var(--map-max)', marginInline: 'auto' }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path
            d={path}
            stroke="#fde68a"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={path}
            stroke="#f59e0b"
            strokeWidth="0.8"
            strokeDasharray="2 3"
            fill="none"
          />
        </svg>
        {/* decorations */}
        <span className="emoji absolute left-[6%] top-[55%] text-4xl">🌳</span>
        <span className="emoji absolute right-[8%] top-[42%] text-4xl">🌷</span>
        <span className="emoji absolute right-[10%] top-[6%] text-4xl">🏰</span>
        <span className="emoji absolute right-[10%] top-[86%] text-4xl">🍄</span>
        <span className="emoji absolute left-[46%] top-[20%] text-3xl">☁️</span>
        <span className="emoji absolute left-[8%] top-[12%] text-3xl">🌈</span>

        {/* Pufu stands at the current station */}
        {(() => {
          const cur = frontierUnit(p);
          const idx = cur ? STAGES.findIndex((st) => st.id === cur.stageId) : STAGES.length - 1;
          const spot = spots[idx];
          return (
            <div
              className="pointer-events-none absolute z-10 transition-all duration-1000"
              style={{ left: `calc(${spot.x}% + 2.2rem)`, top: `calc(${spot.y}% - 5.5rem)` }}
            >
              <Mascot mood="wave" size={56} className="animate-bob sm:hidden" />
              <Mascot mood="wave" size={70} className="hidden animate-bob sm:block" />
            </div>
          );
        })()}

        {STAGES.map((s, i) => {
          const open = stageUnlocked(p, s);
          const done = stageComplete(p, s);
          const stars = stageStars(p, s);
          return (
            <button
              key={s.id}
              onClick={() => {
                if (!open) {
                  sfx.oops();
                  speakHe('השלב הזה עוד נעול. קודם מסיימים את התחנות של השלב הקודם');
                  return;
                }
                sfx.tap();
                speakHe(s.title);
                go({ name: 'stage', stageId: s.id });
              }}
              className="tap absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: `${spots[i].x}%`, top: `${spots[i].y}%` }}
            >
              <span
                className={`emoji grid h-20 w-20 place-items-center rounded-full border-[6px] border-white text-4xl shadow-xl sm:h-28 sm:w-28 sm:border-8 sm:text-5xl ${
                  open ? '' : 'grayscale'
                } ${open && !done ? 'animate-bob' : ''}`}
                style={{ background: open ? s.color : '#cbd5e1' }}
              >
                {open ? s.emoji : '🔒'}
              </span>
              <span className="mt-1 whitespace-nowrap rounded-full bg-white/90 px-3 py-0.5 text-base font-bold text-violet-900 shadow sm:text-lg">
                {s.title}
              </span>
              {open && (
                <span className="text-lg font-bold text-amber-600">
                  ⭐ {stars}/{s.units.length * 3}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* bottom actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button onClick={() => go({ name: 'wardrobe' })} className="tap flex h-20 items-center justify-center gap-2 rounded-3xl bg-gradient-to-l from-pink-200 to-violet-200 text-2xl font-bold text-violet-900 shadow">
          <span className="emoji text-4xl">🏡</span> פופו
        </button>
        <button onClick={() => go({ name: 'album' })} className="tap flex h-20 items-center justify-center gap-2 rounded-3xl bg-white text-2xl font-bold text-violet-900 shadow">
          <span className="emoji text-4xl">📒</span> מדבקות
        </button>
        <button onClick={() => go({ name: 'badges' })} className="tap flex h-20 items-center justify-center gap-2 rounded-3xl bg-white text-2xl font-bold text-violet-900 shadow">
          <span className="emoji text-4xl">🏅</span> תגים
        </button>
        <button onClick={() => go({ name: 'parents' })} className="tap flex h-20 items-center justify-center gap-2 rounded-3xl bg-white text-xl font-bold text-slate-500 shadow">
          <span className="emoji text-3xl">🔒</span> הורים
        </button>
      </div>
      <div className="flex justify-center">
        <SpeakHeButton text={`שלום ${p.name}! בחרי תחנה במפה, או צאי להרפתקת היום`} />
      </div>
      <p className="text-center text-xs text-slate-400" dir="ltr">
        גרסה {APP_VERSION}
      </p>
    </div>
  );
}
