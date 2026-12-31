import React, { useEffect, useState } from 'react';
import { isoToday } from '../lib/helpers';

const KEY = 'hub-celebrated';
const COLORS = ['#f4b740', '#41c295', '#7aa5ff', '#f27a8a', '#b48cff'];

/** Full-screen pop shown once a day when every habit for today is done. */
export const Celebration: React.FC<{ done: boolean; total: number }> = ({ done, total }) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!done) {
      setOpen(false);
      return;
    }
    try {
      if (localStorage.getItem(KEY) === isoToday()) return;
      localStorage.setItem(KEY, isoToday());
    } catch {
      // storage unavailable: still celebrate
    }
    setOpen(true);
  }, [done]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All habits complete"
      onClick={() => setOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/55 p-6"
    >
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="confetti"
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 12) * 0.12}s`,
            animationDuration: `${2.2 + (i % 5) * 0.35}s`,
          }}
        />
      ))}
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-in relative w-full max-w-xs rounded-3xl border border-[var(--line)] bg-[var(--panel)] p-7 text-center shadow-2xl"
      >
        <div className="text-6xl" aria-hidden="true">🏆</div>
        <h3 className="font-display mt-3 text-2xl font-bold text-[var(--text)]">All done today!</h3>
        <p className="mt-1.5 text-sm text-[var(--muted)]">
          You completed all {total} {total === 1 ? 'habit' : 'habits'}. Great work.
        </p>
        <button
          type="button"
          autoFocus
          onClick={() => setOpen(false)}
          className="mt-5 min-h-[44px] w-full rounded-xl bg-[var(--habits)] text-sm font-semibold text-[var(--habits-ink)]"
        >
          Keep it up
        </button>
      </div>
    </div>
  );
};
