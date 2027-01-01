import React from 'react';
import { ChevronRight } from 'lucide-react';
import { MONTHS } from '../data/seed';
import {
  catColorClass,
  computeBudgetStats,
  forYear,
  computeMonth,
  fmtDate,
  getSubProgress,
  greet,
  money,
  monthKey,
  pc,
} from '../lib/helpers';
import type { BudgetData, HabitsData, RouteId, Txn } from '../types';
import { BalanceChart } from './BalanceChart';
import { Celebration } from './Celebration';
import { HabitRingCard } from './HabitRingCard';
import { ProgressRing } from './ProgressRing';

interface HomeViewProps {
  name: string;
  habits: HabitsData;
  budget: BudgetData;
  onToggleHabit: (monthK: string, habitId: string, day: number) => void;
  onToggleSubHabit: (monthK: string, habitId: string, subName: string, day: number, allSubs: string[]) => void;
  onNavigate: (route: RouteId) => void;
  onEditTxn: (txn: Txn) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  name,
  habits,
  budget,
  onToggleHabit,
  onToggleSubHabit,
  onNavigate,
  onEditTxn,
}) => {
  const now = new Date();
  const todayYear = habits.year;
  const todayMonth = habits.month;
  const todayDay = Math.min(now.getDate(), new Date(todayYear, todayMonth, 0).getDate());
  const k = monthKey(todayYear, todayMonth);
  const monthHabits = habits.habits[k] || [];

  const todayCompletion = monthHabits.reduce((sum, h) => {
    const p = getSubProgress(habits, k, h, todayDay);
    return sum + p.done / p.total;
  }, 0);
  const todayPct = monthHabits.length ? todayCompletion / monthHabits.length : 0;

  const M = computeMonth(habits, todayYear, todayMonth);
  const Bstats = computeBudgetStats(forYear(budget, new Date().getFullYear()));

  const recentTxns = [...budget.txns]
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id))
    .slice(0, 5);

  const dateLabel = `${MONTHS[todayMonth - 1]} ${todayDay}, ${todayYear}`;

  return (
    <div className="space-y-5">
      <Celebration
        done={
          todayYear === now.getFullYear() &&
          todayMonth === now.getMonth() + 1 &&
          monthHabits.length > 0 &&
          monthHabits.every((h) => {
            const p = getSubProgress(habits, k, h, todayDay);
            return p.done === p.total;
          })
        }
        total={monthHabits.length}
      />
      {/* Modern Greeting Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--muted)]">{dateLabel}</p>
          <h2 className="font-display mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
            {greet()}
            {name ? `, ${name}` : ''}
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
          <span className="num">Net {money(Bstats.net)}</span>
          <span aria-hidden="true">·</span>
          <span className="num">Habits {pc(M.pct)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Budget Snapshot Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-xs lg:col-span-12">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[var(--text)]">Budget snapshot</h3>
              <button
                type="button"
                onClick={() => onNavigate('budget')}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[var(--budget)] hover:bg-[var(--budget-soft)] whitespace-nowrap shrink-0"
              >
                <span>Overview</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <BalanceChart stats={Bstats} year={new Date().getFullYear()} compact />
          </div>

        </section>

        {/* Today's Habits — one ring per habit, colored by what it's for */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-xs lg:col-span-12">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <ProgressRing
                pct={todayPct}
                size={56}
                stroke={6}
                color="var(--habits)"
                label={`${Math.round(todayCompletion * 10) / 10}/${monthHabits.length}`}
              />
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  Today&apos;s habits
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  {MONTHS[todayMonth - 1]} {todayDay} · {pc(M.pct)} month total
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('habit-tracker')}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[var(--habits)] hover:bg-[var(--habits-soft)] whitespace-nowrap shrink-0"
            >
              <span>Grid</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {monthHabits.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              No habits added for {MONTHS[todayMonth - 1]} yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {monthHabits.map((h) => {
                const stat = M.habits.find((x) => x.id === h.id);
                return (
                  <HabitRingCard
                    key={h.id}
                    habits={habits}
                    year={todayYear}
                    month={todayMonth}
                    item={h}
                    day={todayDay}
                    monthPct={stat?.pct ?? 0}
                    onToggleCheck={onToggleHabit}
                    onToggleSubCheck={onToggleSubHabit}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-xs lg:col-span-12">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[var(--text)]">
              Recent transactions
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('budget-transactions')}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[var(--budget)] hover:bg-[var(--budget-soft)] whitespace-nowrap shrink-0"
            >
              <span>See all</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentTxns.length === 0 ? (
            <p className="py-4 text-sm text-[var(--muted)]">No transactions recorded yet.</p>
          ) : (
            <div className="divide-y divide-[var(--line-soft)]">
              {recentTxns.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onEditTxn(t)}
                  className="flex min-h-[56px] w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-[var(--panel-muted)] -mx-2 px-2 rounded-xl"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${catColorClass(
                      t.cat
                    )}`}
                  >
                    {(t.cat || '?').trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[var(--text)]">
                      {t.title || t.cat || 'Transaction'}
                    </div>
                    <div className="truncate text-xs text-[var(--muted)]">
                      {t.cat || 'Uncategorized'} · {fmtDate(t.date)}
                    </div>
                  </div>
                  <div
                    className={`num shrink-0 text-sm font-bold ${
                      t.type === 'in' ? 'text-[var(--pos)]' : 'text-[var(--text)]'
                    }`}
                  >
                    {t.type === 'in' ? '+' : '−'}
                    {money(t.amount)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
