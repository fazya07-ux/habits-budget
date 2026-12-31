import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { MONTHS } from '../data/seed';
import {
  catColorClass,
  computeBudgetStats,
  forYear,
  computeMonth,
  fmtDate,
  getHabitSubs,
  getSubProgress,
  goalTotals,
  greet,
  isCheckOn,
  isSubCheckOn,
  money,
  monthKey,
  pc,
  portfolioTotals,
} from '../lib/helpers';
import type { BudgetData, HabitsData, RouteId, Txn } from '../types';
import { BalanceChart } from './BalanceChart';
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
  const gt = goalTotals(budget);
  const pTot = portfolioTotals(budget);

  const recentTxns = [...budget.txns]
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id))
    .slice(0, 5);

  const dateLabel = `${MONTHS[todayMonth - 1]} ${todayDay}, ${todayYear}`;

  return (
    <div className="space-y-5">
      {/* Modern Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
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

      {/* Main 2-column Desktop Grid — Budget first after Home greeting on desktop for balance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Budget Snapshot Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-xs lg:col-span-6">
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

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line-soft)] pt-4">
            <button
              type="button"
              onClick={() => onNavigate('budget-savings')}
              className="rounded-xl bg-[var(--panel-muted)] p-3 text-left transition-colors hover:bg-[var(--line-soft)]"
            >
              <div className="text-xs text-[var(--muted)]">Savings acquired</div>
              <div className="num font-display mt-0.5 text-lg font-bold text-[var(--text)]">
                {money(gt.a)}
              </div>
              <div className="num text-xs text-[var(--muted)]">of {money(gt.p)}</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('budget-investments')}
              className="rounded-xl bg-[var(--panel-muted)] p-3 text-left transition-colors hover:bg-[var(--line-soft)]"
            >
              <div className="text-xs text-[var(--muted)]">Investments</div>
              <div className="num font-display mt-0.5 text-lg font-bold text-[var(--text)]">
                {money(pTot.totalValue)}
              </div>
              <div className="num text-xs text-[var(--muted)]">
                {pTot.count} {pTot.count === 1 ? 'asset' : 'assets'} tracked
              </div>
            </button>
          </div>
        </section>

        {/* Today's Habits Card with Sub-Habits */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <ProgressRing
                pct={todayPct}
                size={68}
                stroke={7}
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
            <div className="mt-4 space-y-2">
              {/* Sub-habit cards (e.g. Namaj with Fajr / Dhuhr / Asr / Maghrib / Isha) */}
              {monthHabits
                .filter((h) => getHabitSubs(h).length > 0)
                .map((h) => {
                  const subs = getHabitSubs(h);
                  const prog = getSubProgress(habits, k, h, todayDay);
                  const allDone = prog.done === prog.total;
                  return (
                    <div
                      key={h.id}
                      className={`rounded-xl border p-3 transition-colors ${
                        allDone
                          ? 'border-[var(--habits)]/40 bg-[var(--habits-soft)]/70'
                          : 'border-[var(--line-soft)] bg-[var(--panel-muted)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text)]">{h.name}</span>
                        <span className="num text-xs font-semibold text-[var(--habits)]">
                          {prog.done}/{prog.total}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--panel)]">
                        <div
                          className="h-full rounded-full bg-[var(--habits)] transition-[width] duration-200"
                          style={{ width: `${Math.round((prog.done / prog.total) * 100)}%` }}
                        />
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {subs.map((sub) => {
                          const sOn = isSubCheckOn(habits, k, h.id, sub, todayDay);
                          return (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => onToggleSubHabit(k, h.id, sub, todayDay, subs)}
                              aria-pressed={sOn}
                              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                                sOn
                                  ? 'border-[var(--habits)] bg-[var(--habits)] text-[var(--habits-ink)]'
                                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--habits)]'
                              }`}
                            >
                              {sOn && <Check className="h-3 w-3 stroke-[2.8]" />}
                              <span>{sub}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

              {/* Regular habit grid */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {monthHabits
                  .filter((h) => getHabitSubs(h).length === 0)
                  .map((h) => {
                    const checked = isCheckOn(habits, k, h.id, todayDay);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onToggleHabit(k, h.id, todayDay)}
                        className={`flex min-h-[46px] items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                          checked
                            ? 'border-[var(--habits)]/40 bg-[var(--habits-soft)] text-[var(--text)]'
                            : 'border-[var(--line-soft)] bg-[var(--panel-muted)] text-[var(--text)] hover:border-[var(--line)]'
                        }`}
                      >
                        <span
                          className={`flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            checked
                              ? 'border-[var(--habits)] bg-[var(--habits)] text-[var(--habits-ink)]'
                              : 'border-[var(--line)] bg-[var(--panel)]'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                        </span>
                        <span className="truncate text-sm font-medium">{h.name}</span>
                      </button>
                    );
                  })}
              </div>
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
