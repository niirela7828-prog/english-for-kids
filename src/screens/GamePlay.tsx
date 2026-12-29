import { useCallback, useMemo, useRef, useState } from 'react';
import type { GameId, Item } from '../lib/types';
import { GAMES, buildable, isEasyPool } from '../lib/curriculum';
import { useProfile } from '../lib/store';
import { pickTargets, updateStat } from '../lib/srs';
import { sfx } from '../lib/sounds';
import { speakHe, stopSpeech } from '../lib/speech';
import { confetti } from '../components/Confetti';
import { MascotSays, Mascot, type Mood } from '../components/Mascot';
import { Instruction } from '../components/Speak';
import { Coins, Modal, ProgressDots, Stars, TopBar, XPBar } from '../components/ui';
import { Chest } from '../components/Chest';
import { accuracyToStars } from '../lib/progress';
import { newBadges, playerLevel, starsToCoins, xpForAnswer, type Badge } from '../lib/rewards';
import { ENCOURAGE, PRAISE, pick, todayKey } from '../lib/util';
import type { GameProps } from '../games/common';
import ListenChoose from '../games/ListenChoose';
import Balloons from '../games/Balloons';
import Match from '../games/Match';
import Memory from '../games/Memory';
import QA from '../games/QA';
import Moles from '../games/Moles';
import YesNo from '../games/YesNo';
import Fishing from '../games/Fishing';
import Echo from '../games/Echo';
import Feed from '../games/Feed';
import Missing from '../games/Missing';
import Reveal from '../games/Reveal';
import Shadow from '../games/Shadow';
import Race from '../games/Race';
import Boxes from '../games/Boxes';
import Spy from '../games/Spy';
import Frog from '../games/Frog';
import Parrot from '../games/Parrot';
import { BuildWord, SentenceOrder } from '../games/Sequence';

const COMPONENTS: Record<GameId, (p: GameProps) => JSX.Element> = {
  listen: ListenChoose,
  balloons: Balloons,
  match: Match,
  memory: Memory,
  build: BuildWord,
  order: SentenceOrder,
  qa: QA,
  moles: Moles,
  yesno: YesNo,
  fishing: Fishing,
  echo: Echo,
  feed: Feed,
  missing: Missing,
  reveal: Reveal,
  shadow: Shadow,
  race: Race,
  boxes: Boxes,
  spy: Spy,
  frog: Frog,
  parrot: Parrot,
};

/** How many questions each game asks (5–8). */
function makeTargets(game: GameId, pool: Item[], level: number, p: Parameters<typeof pickTargets>[2], easy = false): Item[] {
  if (easy) return pickTargets(pool, Math.min(game === 'memory' ? 3 : 4, game === 'memory' ? pool.length : 4), p);
  switch (game) {
    case 'memory':
      return pickTargets(pool, Math.min(level <= 1 ? 3 : level === 2 ? 4 : 6, pool.length), p);
    case 'match':
      return pickTargets(pool, Math.min(6, pool.length), p);
    case 'build':
      return pickTargets(pool.filter(buildable), 5, p);
    case 'order':
      return pickTargets(pool.filter((i) => i.en.split(' ').length >= 2), 5, p);
    case 'qa':
      return pickTargets(pool.filter((i) => i.q), 5, p);
    case 'boxes':
    case 'parrot':
      return pickTargets(pool, 4, p);
    case 'echo':
    case 'missing':
      return pickTargets(pool, 5, p);
    default:
      return pickTargets(pool, 6, p);
  }
}

export function GamePlay({
  game,
  pool,
  unitId,
  title,
  inQuest = false,
  onContinue,
}: {
  game: GameId;
  pool: Item[];
  /** stars are saved for this unit (omit for mixed review rounds) */
  unitId?: string;
  title?: string;
  /** part of an adventure: the treasure chest comes at the end of the adventure instead of after this game */
  inQuest?: boolean;
  onContinue: (stars: number) => void;
}) {
  const { p, update } = useProfile();
  const [run, setRun] = useState(0);
  const meta = GAMES[game];
  return (
    <div className="min-h-full pb-28">
      <TopBar title={title ?? meta.title} emoji={meta.emoji} right={<XPBar xp={p.xp} compact />} />
      <Round
        key={run}
        game={game}
        pool={pool}
        unitId={unitId}
        inQuest={inQuest}
        onAgain={() => setRun((r) => r + 1)}
        onContinue={onContinue}
        update={update}
      />
    </div>
  );
}

function Round({
  game,
  pool,
  unitId,
  inQuest,
  onAgain,
  onContinue,
  update,
}: {
  game: GameId;
  pool: Item[];
  unitId?: string;
  inQuest: boolean;
  onAgain: () => void;
  onContinue: (stars: number) => void;
  update: ReturnType<typeof useProfile>['update'];
}) {
  const { p } = useProfile();
  // little-ones mode (first-steps words): always 2 choices, short rounds, spoken instructions
  const easy = useMemo(() => isEasyPool(pool), [pool]);
  const [level, setLevel] = useState(easy ? 1 : p.level);
  const targets = useMemo(() => makeTargets(game, pool, easy ? 1 : p.level, p, easy), []); // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(new Map<number, boolean>());
  const solved = useRef(new Set<number>());
  const streak = useRef({ right: 0, wrong: 0 });
  const [doneCount, setDoneCount] = useState(0);
  const [bubble, setBubble] = useState<{ text: string; mood: Mood } | null>(null);
  const bubbleTimer = useRef<number>();
  const [result, setResult] = useState<{ stars: number; coins: number; badges: Badge[]; xp: number; levelUp: number | null } | null>(null);
  const [chestOpen, setChestOpen] = useState(false);
  // game feel: combo streak, points flying up, XP
  const [combo, setCombo] = useState(0);
  const comboRef = useRef(0);
  const xpRef = useRef(0);
  const [floaters, setFloaters] = useState<{ id: number; text: string }[]>([]);
  const floatId = useRef(0);
  const floatUp = (text: string) => {
    const id = ++floatId.current;
    setFloaters((f) => [...f, { id, text }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1200);
  };

  const say = (text: string, mood: Mood) => {
    setBubble({ text, mood });
    clearTimeout(bubbleTimer.current);
    bubbleTimer.current = window.setTimeout(() => setBubble(null), 1800);
  };

  const report = useCallback(
    (q: number, correct: boolean) => {
      const isFirst = !first.current.has(q);
      if (isFirst) {
        first.current.set(q, correct);
        // adaptive difficulty (not in little-ones mode, which always stays at 2 choices)
        const s = streak.current;
        if (easy) {
          s.right = s.wrong = 0;
        } else if (correct) {
          s.right++;
          s.wrong = 0;
          if (s.right >= 5) {
            s.right = 0;
            setLevel((l) => Math.min(3, l + 1));
          }
        } else {
          s.wrong++;
          s.right = 0;
          if (s.wrong >= 2) {
            s.wrong = 0;
            setLevel((l) => Math.max(1, l - 1));
          }
        }
      }
      if (correct) {
        if (!solved.current.has(q)) {
          solved.current.add(q);
          setDoneCount(solved.current.size);
          const firstTry = first.current.get(q) === true;
          comboRef.current = firstTry ? comboRef.current + 1 : 0;
          setCombo(comboRef.current);
          const gained = xpForAnswer(firstTry, comboRef.current);
          xpRef.current += gained;
          floatUp(`+${gained}`);
        }
        sfx.correct();
        confetti(false);
        say(comboRef.current >= 3 ? `קומבו ${comboRef.current}! 🔥` : pick(PRAISE), 'cheer');
      } else {
        if (isFirst) {
          comboRef.current = 0;
          setCombo(0);
        }
        sfx.oops();
        const msg = pick(ENCOURAGE);
        say(msg, 'think');
        speakHe(msg);
      }
    },
    [],
  );

  const onDone = useCallback(
    (accOverride?: number) => {
      const firsts = [...first.current.values()];
      const acc = accOverride ?? (firsts.length ? firsts.filter(Boolean).length / firsts.length : 1);
      const stars = accuracyToStars(acc);
      const coins = starsToCoins(stars);
      const apply = (prof: typeof p) => {
        const words = { ...prof.words };
        first.current.forEach((ok, q) => {
          const it = targets[q];
          if (it) words[it.id] = updateStat(words[it.id], ok);
        });
        const d = todayKey();
        return {
          ...prof,
          words,
          xp: prof.xp + xpRef.current,
          coins: prof.coins + coins,
          gamesPlayed: prof.gamesPlayed + 1,
          level: easy ? prof.level : level,
          days: prof.days.includes(d) ? prof.days : [...prof.days, d],
          stars: unitId
            ? { ...prof.stars, [unitId]: { ...prof.stars[unitId], [game]: Math.max(stars, prof.stars[unitId]?.[game] ?? 0) } }
            : prof.stars,
        };
      };
      const earned = newBadges(apply(p));
      update((prof) => {
        const next = apply(prof);
        return { ...next, badges: [...new Set([...next.badges, ...earned.map((b) => b.id)])] };
      });
      const before = playerLevel(p.xp).level;
      const after = playerLevel(p.xp + xpRef.current).level;
      setResult({ stars, coins, badges: earned, xp: xpRef.current, levelUp: after > before ? after : null });
      sfx.win();
      if (stars >= 2) confetti(true);
      speakHe(
        after > before
          ? `וואו! עלית לרמה ${after}!`
          : stars === 3
          ? 'כל הכבוד! קיבלת שלושה כוכבים!'
          : stars === 2
            ? 'יפה מאוד! קיבלת שני כוכבים!'
            : 'כל הכבוד שניסית! בפעם הבאה יהיה עוד יותר טוב!',
      );
    },
    [game, level, targets, unitId, update, p],
  );

  const Game = COMPONENTS[game];
  const kind = targets[0]?.kind ?? 'word';

  if (!targets.length) return <p className="p-8 text-center text-2xl">אין כאן מספיק תוכן למשחק הזה 🙈</p>;

  return (
    <div className="flex flex-col gap-4 px-3 pt-2">
      <Instruction text={(easy || kind === 'sentence') && game === 'memory' ? 'הפכי קלפים ומצאי שתי תמונות שוות' : GAMES[game].instruction(kind)} auto={easy} />
      <div className="relative flex items-center justify-center gap-3">
        <ProgressDots done={doneCount} total={targets.length} />
        {combo >= 2 && (
          <span key={combo} className="animate-pop rounded-full bg-gradient-to-l from-orange-400 to-rose-500 px-3 py-1 text-xl font-bold text-white shadow">
            🔥 x{combo}
          </span>
        )}
      </div>
      <Game pool={pool} targets={targets} level={level} easy={easy} report={report} onDone={onDone} />

      <div className="pointer-events-none fixed bottom-2 right-2 z-20">
        <MascotSays text={bubble?.text} mood={bubble?.mood ?? 'happy'} size={80} />
        {floaters.map((f) => (
          <span key={f.id} className="absolute -top-6 right-6 animate-floatUp text-3xl font-bold text-amber-500 drop-shadow">
            {f.text} ⭐
          </span>
        ))}
      </div>

      {result && (
        <Modal>
          <Mascot mood="cheer" size={110} className="mx-auto animate-bob" />
          <div className="my-3 animate-pop">
            <Stars n={result.stars} size="text-6xl" />
          </div>
          <div className="mb-3 flex flex-wrap justify-center gap-2">
            {(inQuest || chestOpen) && <Coins n={result.coins} />}
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-2xl font-bold text-orange-600 shadow-sm">
              ⭐ +{result.xp}
            </span>
          </div>
          {result.levelUp && (
            <div className="mb-3 animate-pop rounded-2xl bg-gradient-to-l from-amber-200 to-pink-200 p-3 text-3xl font-bold text-violet-900">
              🚀 רמה חדשה: {result.levelUp}!
            </div>
          )}
          {!inQuest && (
            <div className="mb-2">
              <Chest onOpened={() => setChestOpen(true)} />
            </div>
          )}
          {result.badges.length > 0 && (
            <div className="mb-2 flex flex-wrap justify-center gap-2">
              {result.badges.map((b) => (
                <span key={b.id} className="animate-pop rounded-full bg-amber-50 px-3 py-1 text-lg font-bold text-amber-700 ring-2 ring-amber-200">
                  <span className="emoji text-2xl">{b.emoji}</span> {b.title}
                </span>
              ))}
            </div>
          )}
          <div className={`mt-4 flex justify-center gap-4 ${inQuest || chestOpen ? '' : 'invisible'}`}>
            <button
              aria-label="שוב"
              onClick={() => {
                stopSpeech();
                onAgain();
              }}
              className="tap grid h-20 w-20 place-items-center rounded-full bg-sky-200 text-4xl shadow"
            >
              🔁
            </button>
            <button
              aria-label="המשך"
              onClick={() => {
                stopSpeech();
                onContinue(result.stars);
              }}
              className="tap grid h-20 w-32 place-items-center rounded-full bg-emerald-400 text-4xl shadow-lg"
            >
              ✔️
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
