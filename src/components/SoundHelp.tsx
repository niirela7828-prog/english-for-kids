import { useEffect, useState } from 'react';
import { isSpeechBlocked, onSpeechBlocked, retrySpeechInTap } from '../lib/speech';
import { unlockSound } from '../lib/sounds';

/** A big "tap to hear" button, shown when the device isn't letting the app speak yet. */
export function SoundHelp() {
  const [blocked, setBlocked] = useState(isSpeechBlocked());
  useEffect(() => onSpeechBlocked(setBlocked), []);
  if (!blocked) return null;
  return (
    <button
      onClick={() => {
        unlockSound();
        retrySpeechInTap();
      }}
      className="tap fixed inset-x-0 bottom-6 z-50 mx-auto flex w-fit animate-glow items-center gap-3 rounded-full bg-violet-600 px-8 py-4 text-3xl font-bold text-white shadow-2xl"
    >
      <span className="emoji text-5xl">🔊</span> הקישי כאן כדי לשמוע
    </button>
  );
}
