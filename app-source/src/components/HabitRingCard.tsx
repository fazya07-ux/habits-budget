import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Droplet, Dumbbell, GraduationCap, Moon, Sparkles, Sprout } from 'lucide-react';
import { ProgressRing } from './ProgressRing';
import {
  categoryAccentVar,
  categorySoftVar,
  getHabitSubs,
  getSubProgress,
  habitCategory,
  habitStreakInMonth,
  isSubCheckOn,
  monthKey,
  pc,
} from '../lib/helpers';
import type { HabitItem, HabitsData } from '../types';

const CATEGORY_ICON = {
  spirit: Moon,
  learn: GraduationCap,
  health: Dumbbell,
  craft: BookOpen,
  rest: Droplet,
  grow: Sprout,
} as const;

interface HabitRingCardProps {
  habits: HabitsData;
  year: number;
  month: number;
  item: HabitItem;
  day: number;
  monthPct: number;
  onToggleCheck: (monthK: string, habitId: string, day: number) => void;
  onToggleSubCheck: (monthK: string, habitId: string, subName: string, day: number, allSubs: string[]) => void;
}

export const HabitRingCard: React.FC<HabitRingCardProps> = ({
  habits,
  year,
  month,
  item,
  day,
  monthPct,
  onToggleCheck,
  onToggleSubCheck,
}) => {
  const k = monthKey(year, month);
  const subs = getHabitSubs(item);
  const hasSubs = subs.length > 0;
  const progress = getSubProgress(habits, k, item, day);
  const done = progress.total > 0 && progress.done === progress.total;
  const streak = habitStreakInMonth(habits, year, month, item.name, day);
  const cat = habitCategory(item.name);
  const Icon = CATEGORY_ICON[cat];
  const accent = categoryAccentVar(cat);
  const soft = categorySoftVar(cat);

  const [spark, setSpark] = useState(false);
  const wasDone = useRef(done);
  useEffect(() => {
    if (done && !wasDone.current) {
      setSpark(true);
      const t = setTimeout(() => setSpark(false), 650);
      return () => clearTimeout(t);
    }
    wasDone.current = done;
    return undefined;
  }, [done]);
  useEffect(() => {
    wasDone.current = done;
  }, [done]);

  const ring = (
    <ProgressRing
      pct={progress.total ? progress.done / progress.total : 0}
      size={108}
      stroke={9}
      color={accent}
      label={done ? '✓' : `${progress.done}/${progress.total}`}
    />
  );

  const handleRingTap = () => {
    if (!hasSubs) {
      onToggleCheck(k, item.id, day);
      return;
    }
    // One tap completes every remaining sub-habit; tapping again clears them all.
    const toFlip = done ? subs : subs.filter((s) => !isSubCheckOn(habits, k, item.id, s, day));
    toFlip.forEach((s) => onToggleSubCheck(k, item.id, s, day, subs));
  };

  return (
    <div className="ring-card p-4" data-done={done} style={{ ['--cat' as string]: accent }}>
      {spark && (
        <div className="ring-spark" aria-hidden="true">
          <Sparkles className="h-10 w-10" style={{ color: accent }} />
        </div>
      )}
      <div
        role="button"
        tabIndex={0}
        onClick={handleRingTap}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleRingTap();
          }
        }}
        aria-label={`${item.name}: ${progress.done} of ${progress.total} today${done ? ', complete' : ''}`}
        aria-pressed={done}
        className="relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        style={{ ['--tw-ring-color' as string]: accent }}
      >
        {ring}
        <div className="w-full text-center">
          <div className="truncate text-sm font-semibold text-[var(--text)]" title={item.name}>
            {item.name}
          </div>
          <div className="mt-1 flex items-center justify-center gap-2.5 text-[11px] text-[var(--muted)]">
            <span>
              <span className="num font-semibold text-[var(--text)]">{streak}</span> streak
            </span>
            <span className="h-3 w-px bg-[var(--line)]" aria-hidden="true" />
            <span>
              <span className="num font-semibold text-[var(--text)]">{pc(monthPct)}</span> this month
            </span>
          </div>
        </div>
        <span
          className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full"
          style={{ background: soft, color: accent }}
          aria-hidden="true"
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>

      {hasSubs && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {subs.map((s) => {
            const on = isSubCheckOn(habits, k, item.id, s, day);
            return (
              <button
                key={s}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSubCheck(k, item.id, s, day, subs);
                }}
                aria-pressed={on}
                className="min-h-[28px] rounded-full border px-2.5 text-[11px] font-semibold transition-colors"
                style={
                  on
                    ? { background: accent, borderColor: accent, color: 'var(--panel)' }
                    : { borderColor: 'var(--line)', color: 'var(--muted)' }
                }
              >
                {s}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
