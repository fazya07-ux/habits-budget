import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { DOW, MONTHS } from '../data/seed';
import {
  computeMonth,
  computeWeeks,
  getHabitSubs,
  getSubProgress,
  isCheckOn,
  isSubCheckOn,
  monthKey,
  pc,
} from '../lib/helpers';
import type { HabitsData, RouteId } from '../types';
import { HabitRingCard } from './HabitRingCard';
import { ProgressRing } from './ProgressRing';

interface HabitsViewProps {
  route: RouteId;
  habits: HabitsData;
  onNavigate: (route: RouteId) => void;
  onChangeMonth: (year: number, month: number) => void;
  onToggleCheck: (monthK: string, habitId: string, day: number) => void;
  onToggleSubCheck: (monthK: string, habitId: string, subName: string, day: number, allSubs: string[]) => void;
  onOpenManage: () => void;
}

export const HabitsView: React.FC<HabitsViewProps> = ({
  route,
  habits,
  onNavigate,
  onChangeMonth,
  onToggleCheck,
  onToggleSubCheck,
  onOpenManage,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { year, month } = habits;
  const k = monthKey(year, month);
  const M = computeMonth(habits, year, month);
  const weekRows = computeWeeks(M);
  const monthHabits = habits.habits[k] || [];

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() + 1 === month;
  const todayDay = today.getDate();

  const shiftMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    onChangeMonth(y, m);
  };

  const sortedTop = [...M.habits].sort((a, b) => b.pct - a.pct || b.done - a.done);

  return (
    <div className="space-y-4">
      {/* Sub-navigation + Month Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl bg-[var(--line-soft)] p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={route === 'habits'}
            onClick={() => onNavigate('habits')}
            className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              route === 'habits'
                ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={route === 'habit-tracker'}
            onClick={() => onNavigate('habit-tracker')}
            className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              route === 'habit-tracker'
                ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Tracker Grid
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--habits)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <select
            aria-label="Select month"
            value={month}
            onChange={(e) => onChangeMonth(year, Number(e.target.value))}
            className="min-h-[40px] rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs font-semibold text-[var(--text)]"
          >
            {MONTHS.map((mName, idx) => (
              <option key={mName} value={idx + 1}>
                {mName}
              </option>
            ))}
          </select>
          <input
            aria-label="Select year"
            type="number"
            min={2020}
            max={2035}
            value={year}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (v >= 2020 && v <= 2035) onChangeMonth(v, month);
            }}
            className="num min-h-[40px] w-20 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2.5 text-center text-xs font-semibold text-[var(--text)]"
          />
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--habits)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {route === 'habits' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {isCurrentMonth && monthHabits.length > 0 && (
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-12">
              <h2 className="font-display text-lg font-bold text-[var(--text)]">Today</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {monthHabits.map((h) => {
                  const stat = M.habits.find((x) => x.id === h.id);
                  return (
                    <HabitRingCard
                      key={h.id}
                      habits={habits}
                      year={year}
                      month={month}
                      item={h}
                      day={todayDay}
                      monthPct={stat?.pct ?? 0}
                      onToggleCheck={onToggleCheck}
                      onToggleSubCheck={onToggleSubCheck}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Summary Ring */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-5">
            <h2 className="text-xs font-semibold text-[var(--muted)]">
              {MONTHS[month - 1]} {year} Summary
            </h2>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <ProgressRing
                pct={M.pct}
                size={128}
                stroke={12}
                color="var(--habits)"
                label={pc(M.pct)}
                sublabel="completed"
              />
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-[var(--muted)]">Check-ins</div>
                  <div className="num font-display text-2xl font-bold text-[var(--text)]">
                    {M.total}
                    <span className="text-base font-medium text-[var(--muted)]"> / {M.possible}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--muted)]">Active habits</div>
                  <div className="num font-display text-2xl font-bold text-[var(--text)]">
                    {M.habits.length}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Weekly Breakdown */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-7">
            <h2 className="text-xs font-semibold text-[var(--muted)]">Weekly Breakdown</h2>
            <div className="mt-3 divide-y divide-[var(--line-soft)]">
              {weekRows.map((w) => (
                <div
                  key={w.n}
                  className="grid grid-cols-[84px_1fr_84px_44px] items-center gap-3 py-2.5"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--text)]">Week {w.n}</div>
                    <div className="num text-[11px] text-[var(--muted)]">
                      {w.a}–{w.b}
                    </div>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--line-soft)]">
                    <div
                      className="h-full rounded-full bg-[var(--habits)] transition-[width] duration-300"
                      style={{ width: `${Math.round(w.pct * 100)}%` }}
                    />
                  </div>
                  <div className="num text-right text-xs text-[var(--muted)]">
                    {w.done}/{w.possible}
                  </div>
                  <div className="num text-right text-xs font-bold text-[var(--text)]">
                    {pc(w.pct)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Daily Completion Bar Chart */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-12">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--muted)]">Daily Progress</h2>
              <span className="num text-xs text-[var(--muted)]">{M.dim} days</span>
            </div>
            <svg viewBox="0 0 740 160" className="block h-auto w-full" role="img" aria-label="Daily habit completion percentage bar chart">
              {[0, 0.5, 1].map((g) => {
                const yy = 16 + 114 * (1 - g);
                return (
                  <g key={g}>
                    <line
                      x1="28"
                      x2="728"
                      y1={yy}
                      y2={yy}
                      stroke={g === 0 ? 'var(--line)' : 'var(--line-soft)'}
                    />
                    <text
                      x="22"
                      y={yy + 3.5}
                      textAnchor="end"
                      fill="var(--muted)"
                      fontSize="10"
                      className="num"
                    >
                      {Math.round(g * 100)}%
                    </text>
                  </g>
                );
              })}
              {M.days.map((d, i) => {
                const slot = 700 / M.dim;
                const bw = Math.max(6, slot * 0.62);
                const x = 28 + i * slot + (slot - bw) / 2;
                const h = Math.max(d.pct > 0 ? 4 : 2, d.pct * 114);
                const y = 130 - h;
                return (
                  <g key={d.day}>
                    <rect
                      x={x}
                      y={y}
                      width={bw}
                      height={h}
                      rx="3"
                      fill={d.pct > 0 ? 'var(--habits)' : 'var(--line)'}
                      opacity={isCurrentMonth && d.day === todayDay ? 1 : d.pct > 0 ? 0.85 : 0.6}
                    >
                      <title>{`Day ${d.day}: ${Math.round(d.done * 10) / 10}/${M.habits.length} (${pc(d.pct)})`}</title>
                    </rect>
                    <text
                      x={x + bw / 2}
                      y={148}
                      textAnchor="middle"
                      fill={isCurrentMonth && d.day === todayDay ? 'var(--text)' : 'var(--muted)'}
                      fontWeight={isCurrentMonth && d.day === todayDay ? '700' : '400'}
                      fontSize="9.5"
                      className="num"
                    >
                      {d.day}
                    </text>
                  </g>
                );
              })}
            </svg>
          </section>

          {/* Top Habits Ranking */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--muted)]">Habit Rankings</h2>
              <button
                type="button"
                onClick={onOpenManage}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[var(--habits)] hover:bg-[var(--habits-soft)]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Manage &amp; sub-habits</span>
              </button>
            </div>
            {sortedTop.length === 0 ? (
              <p className="py-4 text-sm text-[var(--muted)]">No habits for this month yet.</p>
            ) : (
              <div className="divide-y divide-[var(--line-soft)]">
                {sortedTop.map((h, idx) => (
                  <div
                    key={h.id}
                    className="grid grid-cols-[28px_minmax(0,1.4fr)_minmax(64px,1fr)_48px] items-center gap-3 py-2.5"
                  >
                    <span className="num flex h-6 w-6 items-center justify-center rounded-md bg-[var(--habits-soft)] text-xs font-bold text-[var(--habits)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[var(--text)]">{h.name}</div>
                      <div className="num text-[11px] text-[var(--muted)]">
                        {h.done} of {h.goal} days
                        {h.subs.length > 0 ? ` · ${h.subs.length} sub-habits` : ''}
                      </div>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--line-soft)]">
                      <div
                        className="h-full rounded-full bg-[var(--habits)]"
                        style={{ width: `${Math.round(h.pct * 100)}%` }}
                      />
                    </div>
                    <div className="num text-right text-xs font-bold text-[var(--text)]">
                      {pc(h.pct)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Year Overview */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-5">
            <h2 className="mb-3 text-xs font-semibold text-[var(--muted)]">{year} Overview</h2>
            <div className="space-y-1">
              {MONTHS.map((mName, idx) => {
                const mNum = idx + 1;
                const mc = computeMonth(habits, year, mNum);
                const isCur = mNum === month;
                return (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => onChangeMonth(year, mNum)}
                    className={`grid w-full grid-cols-[40px_1fr_44px] items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors ${
                      isCur ? 'bg-[var(--habits-soft)]' : 'hover:bg-[var(--panel-muted)]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {mName.slice(0, 3)}
                    </span>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--line-soft)]">
                      <div
                        className="h-full rounded-full bg-[var(--habits)]"
                        style={{ width: `${mc.has ? Math.round(mc.pct * 100) : 0}%` }}
                      />
                    </div>
                    <span
                      className={`num text-right text-xs ${
                        mc.has && mc.total > 0
                          ? 'font-semibold text-[var(--text)]'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {mc.has ? pc(mc.pct) : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* Interactive Monthly Tracker Grid with Expandable Sub-Habits */
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] px-4 py-3">
            <p className="text-xs text-[var(--muted)]">
              Tap any cell to mark done · Tap ▸ to expand sub-habits · {M.total}/{M.possible} ({pc(M.pct)})
            </p>
            <button
              type="button"
              onClick={onOpenManage}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--habits)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Manage habits</span>
            </button>
          </div>

          {monthHabits.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[var(--muted)]">
                No habits configured for {MONTHS[month - 1]} {year}.
              </p>
              <button
                type="button"
                onClick={onOpenManage}
                className="mt-3 min-h-[42px] rounded-xl bg-[var(--habits)] px-4 text-xs font-semibold text-[var(--habits-ink)]"
              >
                Add habits
              </button>
            </div>
          ) : (
            <div className="grid-scroll overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-20 min-w-[184px] max-w-[230px] border-b border-r border-[var(--line)] bg-[var(--panel)] px-3 py-2.5 text-left font-semibold text-[var(--muted)]">
                      Habit
                    </th>
                    {Array.from({ length: M.dim }).map((_, idx) => {
                      const d = idx + 1;
                      const dow = new Date(year, month - 1, d).getDay();
                      const isWeekend = dow === 0 || dow === 6;
                      const isToday = isCurrentMonth && d === todayDay;
                      return (
                        <th
                          key={d}
                          className={`min-w-[38px] border-b border-r border-[var(--line-soft)] px-1 py-2 text-center font-medium ${
                            isToday
                              ? 'bg-[var(--today)] text-[var(--text)]'
                              : isWeekend
                                ? 'bg-[var(--panel-muted)] text-[var(--muted)]'
                                : 'bg-[var(--panel)] text-[var(--muted)]'
                          }`}
                        >
                          <div className="text-[10px]">{DOW[dow]}</div>
                          <div className="num text-xs font-bold text-[var(--text)]">{d}</div>
                        </th>
                      );
                    })}
                    <th className="min-w-[54px] border-b border-[var(--line)] bg-[var(--panel)] px-2 py-2 text-right font-semibold text-[var(--muted)]">
                      Done
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {M.habits.map((h) => {
                    const origHabit = monthHabits.find((x) => x.id === h.id)!;
                    const subs = getHabitSubs(origHabit);
                    const hasSubs = subs.length > 0;
                    const isOpen = expanded[h.id] ?? hasSubs;

                    return (
                      <React.Fragment key={h.id}>
                        <tr className="hover:bg-[var(--panel-muted)]/50">
                          <td className="sticky left-0 z-10 border-b border-r border-[var(--line)] bg-[var(--panel)] px-2.5 py-2 font-medium text-[var(--text)]">
                            {hasSubs ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpanded((prev) => ({ ...prev, [h.id]: !isOpen }))
                                }
                                className="flex w-full items-center gap-1.5 text-left"
                              >
                                {isOpen ? (
                                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--habits)]" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                                )}
                                <span className="line-clamp-1 font-semibold" title={h.name}>
                                  {h.name}
                                </span>
                              </button>
                            ) : (
                              <span className="line-clamp-1 pl-5" title={h.name}>
                                {h.name}
                              </span>
                            )}
                          </td>

                          {Array.from({ length: M.dim }).map((_, idx) => {
                            const d = idx + 1;
                            const dow = new Date(year, month - 1, d).getDay();
                            const isWeekend = dow === 0 || dow === 6;
                            const isToday = isCurrentMonth && d === todayDay;

                            if (hasSubs) {
                              const p = getSubProgress(habits, k, origHabit, d);
                              const full = p.done === p.total;
                              const partial = p.done > 0 && !full;
                              return (
                                <td
                                  key={d}
                                  className={`border-b border-r border-[var(--line-soft)] p-0 ${
                                    isToday
                                      ? 'bg-[var(--today)]/60'
                                      : isWeekend
                                        ? 'bg-[var(--panel-muted)]/70'
                                        : ''
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpanded((prev) => ({ ...prev, [h.id]: !isOpen }))
                                    }
                                    aria-label={`${h.name} day ${d}: ${p.done} of ${p.total}`}
                                    className="flex h-10 w-full min-w-[38px] items-center justify-center"
                                  >
                                    <span
                                      className={`num flex h-6 min-w-[26px] items-center justify-center rounded-md px-1 text-[10px] font-bold ${
                                        full
                                          ? 'bg-[var(--habits)] text-[var(--habits-ink)]'
                                          : partial
                                            ? 'bg-[var(--habits-soft)] text-[var(--habits)] border border-[var(--habits)]/40'
                                            : 'border border-[var(--line)] text-[var(--muted)]'
                                      }`}
                                    >
                                      {full ? <Check className="h-3.5 w-3.5 stroke-[2.8]" /> : `${p.done}/${p.total}`}
                                    </span>
                                  </button>
                                </td>
                              );
                            }

                            const checked = isCheckOn(habits, k, h.id, d);
                            return (
                              <td
                                key={d}
                                className={`border-b border-r border-[var(--line-soft)] p-0 ${
                                  isToday
                                    ? 'bg-[var(--today)]/60'
                                    : isWeekend
                                      ? 'bg-[var(--panel-muted)]/70'
                                      : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => onToggleCheck(k, h.id, d)}
                                  aria-label={`${h.name} day ${d}: ${checked ? 'completed' : 'not completed'}`}
                                  aria-pressed={checked}
                                  className="flex h-10 w-full min-w-[38px] items-center justify-center transition-colors"
                                >
                                  <span
                                    className={`flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                                      checked
                                        ? 'border-[var(--habits)] bg-[var(--habits)] text-[var(--habits-ink)]'
                                        : 'border-[var(--line)] bg-transparent hover:border-[var(--habits)]/60'
                                    }`}
                                  >
                                    {checked && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                                  </span>
                                </button>
                              </td>
                            );
                          })}
                          <td className="num border-b border-[var(--line-soft)] px-2 text-right font-semibold text-[var(--text)]">
                            {pc(h.pct)}
                          </td>
                        </tr>

                        {/* Indented Sub-Habit Rows */}
                        {hasSubs &&
                          isOpen &&
                          subs.map((sub) => {
                            let subDoneCount = 0;
                            for (let d = 1; d <= M.dim; d++) {
                              if (isSubCheckOn(habits, k, h.id, sub, d)) subDoneCount++;
                            }
                            return (
                              <tr key={`${h.id}-${sub}`} className="bg-[var(--panel-muted)]/40">
                                <td className="sticky left-0 z-10 border-b border-r border-[var(--line)] bg-[var(--panel-muted)] py-1.5 pl-8 pr-3 text-xs text-[var(--muted)]">
                                  {sub}
                                </td>
                                {Array.from({ length: M.dim }).map((_, idx) => {
                                  const d = idx + 1;
                                  const sChecked = isSubCheckOn(habits, k, h.id, sub, d);
                                  return (
                                    <td
                                      key={d}
                                      className="border-b border-r border-[var(--line-soft)] p-0"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => onToggleSubCheck(k, h.id, sub, d, subs)}
                                        aria-label={`${h.name} - ${sub} day ${d}: ${sChecked ? 'done' : 'not done'}`}
                                        aria-pressed={sChecked}
                                        className="flex h-9 w-full min-w-[38px] items-center justify-center"
                                      >
                                        <span
                                          className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                                            sChecked
                                              ? 'border-[var(--habits)] bg-[var(--habits)] text-[var(--habits-ink)]'
                                              : 'border-[var(--line)] bg-[var(--panel)] hover:border-[var(--habits)]/60'
                                          }`}
                                        >
                                          {sChecked && <Check className="h-3 w-3 stroke-[2.8]" />}
                                        </span>
                                      </button>
                                    </td>
                                  );
                                })}
                                <td className="num border-b border-[var(--line-soft)] px-2 text-right text-[11px] text-[var(--muted)]">
                                  {pc(M.dim ? subDoneCount / M.dim : 0)}
                                </td>
                              </tr>
                            );
                          })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
