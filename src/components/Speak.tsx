import { useEffect, useState, type ReactNode } from 'react';
import { contentLang, hasHebrewVoice, onVoicesChanged, speakEn, speakHe } from '../lib/speech';
import { useStore } from '../lib/store';

/** Arabic script? (direction, font and voice depend on it) */
export const isArabic = (t: string) => /[\u0600-\u06FF]/.test(t);

export function useHebrewVoice() {
  const [has, setHas] = useState(hasHebrewVoice());
  useEffect(() => onVoicesChanged(() => setHas(hasHebrewVoice())), []);
  const { profile } = useStore();
  return has && (profile?.settings.hebrewVoice ?? true);
}

/** Speaker button that reads Hebrew text. Hidden if the device has no Hebrew voice. */
export function SpeakHeButton({ text, className = '' }: { text: string; className?: string }) {
  const has = useHebrewVoice();
  if (!has) return null;
  return (
    <button
      aria-label="הקראה"
      onClick={(e) => {
        e.stopPropagation();
        speakHe(text);
      }}
      className={`tap grid h-16 w-16 shrink-0 place-items-center rounded-full bg-sky-100 text-3xl shadow ${className}`}
    >
      🔈
    </button>
  );
}

/** A Hebrew instruction line with a speaker. `auto` reads it aloud once (for kids who can't read yet). */
export function Instruction({ text, auto = false, children }: { text: string; auto?: boolean; children?: ReactNode }) {
  useEffect(() => {
    if (auto) speakHe(text);
  }, [auto, text]);
  return (
    <div className="flex items-center justify-center gap-3 px-2">
      <SpeakHeButton text={text} />
      <p className="text-2xl font-bold text-violet-900 sm:text-3xl">{children ?? text}</p>
    </div>
  );
}

/** Play (normal) + turtle (slow) buttons for an English text. */
/** 🔊 / 🐢 – plays the text; with `he`, the Hebrew word comes first ("כלב… dog"). */
export function PlayButtons({ text, he, big = false }: { text: string; he?: string; big?: boolean }) {
  const size = big ? 'h-24 w-24 text-5xl' : 'h-16 w-16 text-3xl';
  const play = (slow: boolean) => {
    if (he) speakHe(he);
    speakEn(text, { slow, queue: !!he, lang: contentLang(text) });
  };
  return (
    <div className="flex items-center gap-3" dir="ltr">
      <button aria-label="השמעה" onClick={() => play(false)} className={`tap grid place-items-center rounded-full bg-violet-500 text-white shadow-lg ${size}`}>
        🔊
      </button>
      <button aria-label="השמעה איטית" onClick={() => play(true)} className={`tap grid place-items-center rounded-full bg-emerald-400 shadow-lg ${size}`}>
        🐢
      </button>
    </div>
  );
}

/** English text (LTR) – tapping speaks it. Optional transliteration + translation. */
export function EnText({
  text,
  tr,
  he,
  className = 'text-5xl',
  speak = true,
}: {
  text: string;
  tr?: string;
  he?: string;
  className?: string;
  speak?: boolean;
}) {
  const { profile } = useStore();
  const showTr = profile?.settings.translit ?? true;
  return (
    <div className="flex flex-col items-center gap-1">
      <span
        dir="auto"
        lang={contentLang(text)}
        role={speak ? 'button' : undefined}
        onClick={speak ? () => speakEn(text, { lang: contentLang(text) }) : undefined}
        className={`en font-bold text-slate-800 ${className}`}
      >
        {text}
      </span>
      {(tr && showTr) || he ? (
        <span className="text-xl text-slate-500">
          {tr && showTr && <span className="font-bold text-violet-600">{tr}</span>}
          {tr && showTr && he && ' · '}
          {he}
        </span>
      ) : null}
    </div>
  );
}
