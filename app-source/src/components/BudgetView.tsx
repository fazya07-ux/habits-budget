import React, { useMemo, useRef, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { MONTHS } from '../data/seed';
import {
  allCats,
  catColorClass,
  computeBudgetStats,
  forYear,
  txnYears,
  fmtDate,
  goalTotals,
  goalVals,
  isPlainNumber,
  money,
  pc,
  uid,
} from '../lib/helpers';
import type { BudgetData, Goal, RouteId, Txn } from '../types';
import { BalanceChart } from './BalanceChart';
import { InvestmentsPanel } from './InvestmentsPanel';
import { ProgressRing } from './ProgressRing';
import { SavedMoney } from './SavedMoney';

interface BudgetViewProps {
  route: RouteId;
  budget: BudgetData;
  onNavigate: (route: RouteId) => void;
  onOpenTxn: (txn?: Txn | null, presetType?: 'in' | 'out') => void;
  onUpdateBudget: (next: BudgetData) => void;
  onOpenSettingsCategories: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const SUBTABS: Array<{ id: RouteId; label: string }> = [
  { id: 'budget', label: 'Overview' },
  { id: 'budget-transactions', label: 'Transactions' },
  { id: 'budget-savings', label: 'Savings' },
  { id: 'budget-investments', label: 'Investments' },
];

export const BudgetView: React.FC<BudgetViewProps> = ({
  route,
  budget,
  onNavigate,
  onOpenTxn,
  onUpdateBudget,
  onOpenSettingsCategories,
  searchInputRef,
}) => {
  const [catTab, setCatTab] = useState<'out' | 'in'>('out');
  const [catSort, setCatSort] = useState<'amt' | 'name'>('amt');

  // Transaction filters
  const [txQuery, setTxQuery] = useState('');
  const [txType, setTxType] = useState<'all' | 'in' | 'out'>('all');
  const [txMonth, setTxMonth] = useState('all');
  const [txCat, setTxCat] = useState('all');

  const localSearchRef = useRef<HTMLInputElement | null>(null);
  const sRef = searchInputRef || localSearchRef;

  const [year, setYear] = useState(() => new Date().getFullYear());
  const yearTxns = useMemo(() => forYear(budget, year).txns, [budget, year]);
  const stats = useMemo(() => computeBudgetStats(forYear(budget, year)), [budget, year]);
  const cats = useMemo(() => allCats(budget), [budget]);
  const gt = useMemo(() => goalTotals(budget), [budget]);

  // STRICT category filtering based on selected transaction type!
  const filterCatOptions = useMemo(() => {
    if (txType === 'in') return cats.inc;
    if (txType === 'out') return cats.out;
    return [...new Set([...cats.inc, ...cats.out])];
  }, [cats, txType]);

  const handleTxTypeChange = (next: 'all' | 'in' | 'out') => {
    setTxType(next);
    const allowed =
      next === 'in'
        ? cats.inc
        : next === 'out'
          ? cats.out
          : [...cats.inc, ...cats.out];
    if (txCat !== 'all' && !allowed.includes(txCat)) {
      setTxCat('all');
    }
  };

  const catBreakdown = useMemo(() => {
    const map = catTab === 'out' ? stats.outC : stats.inC;
    const total = catTab === 'out' ? stats.to : stats.ti;
    const rows = Object.entries(map).map(([name, amt]) => ({
      name,
      amt,
      pct: total ? amt / total : 0,
    }));
    rows.sort((a, b) => (catSort === 'amt' ? b.amt - a.amt : a.name.localeCompare(b.name)));
    return rows;
  }, [stats, catTab, catSort]);

  const filteredTxns = useMemo(() => {
    const q = txQuery.trim().toLowerCase();
    return [...yearTxns]
      .filter((t) => {
        if (txType !== 'all' && t.type !== txType) return false;
        if (txMonth !== 'all' && t.month !== txMonth) return false;
        if (txCat !== 'all' && t.cat !== txCat) return false;
        if (q) {
          const hay = `${t.title} ${t.cat} ${t.month} ${t.amount}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id));
  }, [yearTxns, txQuery, txType, txMonth, txCat]);

  const updateGoal = (idx: number, patch: Partial<Goal>) => {
    const goals = budget.goals.map((g, i) => (i === idx ? { ...g, ...patch } : g));
    onUpdateBudget({ ...budget, goals });
  };

  const addGoal = () => {
    const next: Goal = {
      id: uid(),
      name: 'New goal',
      planned: '',
      acquired: '',
      year: '',
      note: '',
      usd: false,
    };
    onUpdateBudget({ ...budget, goals: [...budget.goals, next] });
  };

  const deleteGoal = (idx: number) => {
    const goals = budget.goals.filter((_, i) => i !== idx);
    onUpdateBudget({ ...budget, goals });
  };

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <label className="flex items-center justify-end gap-2 text-xs font-semibold text-[var(--muted)]">
        Year
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="num min-h-[34px] rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs text-[var(--text)]"
        >
          {txnYears(budget).map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[var(--line-soft)] p-1"
          role="tablist"
        >
          {SUBTABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={route === tab.id}
              onClick={() => onNavigate(tab.id)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                route === tab.id
                  ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onOpenTxn(null, 'out')}
          className="hidden min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--budget)] px-3.5 text-xs font-semibold text-[var(--budget-ink)] hover:opacity-90 sm:inline-flex whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add transaction</span>
        </button>
      </div>

      {/* OVERVIEW */}
      {route === 'budget' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5">
            <BalanceChart stats={stats} year={year} />
          </section>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
              <div className="text-xs text-[var(--muted)]">Total income</div>
              <div className="num font-display mt-1 text-xl font-bold text-[var(--pos)]">
                {money(stats.ti)}
              </div>
              <div className="num text-xs text-[var(--muted)]">
                {money(stats.avgIn)} / mo avg
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
              <div className="text-xs text-[var(--muted)]">Total expenses</div>
              <div className="num font-display mt-1 text-xl font-bold text-[var(--neg)]">
                {money(stats.to)}
              </div>
              <div className="num text-xs text-[var(--muted)]">
                {money(stats.avgOut)} / mo avg
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
              <div className="text-xs text-[var(--muted)]">Net balance</div>
              <div className="num font-display mt-1 text-xl font-bold text-[var(--text)]">
                {money(stats.net)}
              </div>
              <div className="num text-xs text-[var(--muted)]">
                {stats.last} mo tracked
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
              <div className="text-xs text-[var(--muted)]">Savings rate</div>
              <div className="num font-display mt-1 text-xl font-bold text-[var(--budget)]">
                {pc(stats.rate)}
              </div>
              <div className="text-xs text-[var(--muted)]">of total income</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Categories Breakdown */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-[var(--line-soft)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setCatTab('out')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                      catTab === 'out'
                        ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    Expenses
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatTab('in')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                      catTab === 'in'
                        ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    Income
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenSettingsCategories}
                    className="text-xs font-semibold text-[var(--budget)] hover:underline"
                  >
                    Manage
                  </button>
                  <select
                    aria-label="Sort categories"
                    value={catSort}
                    onChange={(e) => setCatSort(e.target.value as 'amt' | 'name')}
                    className="rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)]"
                  >
                    <option value="amt">Sort: Amount</option>
                    <option value="name">Sort: Name</option>
                  </select>
                </div>
              </div>

              {catBreakdown.length === 0 ? (
                <p className="py-4 text-sm text-[var(--muted)]">No entries yet.</p>
              ) : (
                <div className="divide-y divide-[var(--line-soft)]">
                  {catBreakdown.map((c) => (
                    <div key={c.name} className="py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${catColorClass(
                              c.name
                            )}`}
                          >
                            {c.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="truncate text-sm font-medium text-[var(--text)]">
                            {c.name}
                          </span>
                        </div>
                        <div className="num text-right text-sm font-semibold text-[var(--text)]">
                          {money(c.amt)}
                          <span className="ml-2 text-xs font-normal text-[var(--muted)]">
                            {pc(c.pct)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--line-soft)]">
                        <div
                          className={`h-full rounded-full ${
                            catTab === 'in' ? 'bg-[var(--pos)]' : 'bg-[var(--budget)]'
                          }`}
                          style={{ width: `${Math.round(c.pct * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quick Recent Transactions */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 lg:col-span-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[var(--text)]">
                  Recent activity
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('budget-transactions')}
                  className="text-xs font-semibold text-[var(--budget)] hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-[var(--line-soft)]">
                {[...yearTxns]
                  .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                  .slice(0, 6)
                  .map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onOpenTxn(t)}
                      className="flex min-h-[54px] w-full items-center gap-3 py-2 text-left hover:bg-[var(--panel-muted)] -mx-2 px-2 rounded-xl"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${catColorClass(
                          t.cat
                        )}`}
                      >
                        {(t.cat || '?').charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-[var(--text)]">
                          {t.title || t.cat}
                        </div>
                        <div className="truncate text-xs text-[var(--muted)]">
                          {t.cat} · {fmtDate(t.date)}
                        </div>
                      </div>
                      <span
                        className={`num shrink-0 text-sm font-bold ${
                          t.type === 'in' ? 'text-[var(--pos)]' : 'text-[var(--text)]'
                        }`}
                      >
                        {t.type === 'in' ? '+' : '−'}
                        {money(t.amount)}
                      </span>
                    </button>
                  ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TRANSACTIONS */}
      {route === 'budget-transactions' && (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Type Filter */}
            <div className="flex items-center gap-1 rounded-xl bg-[var(--line-soft)] p-1">
              {(
                [
                  ['all', 'All'],
                  ['in', 'Income'],
                  ['out', 'Expenses'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleTxTypeChange(val)}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    txType === val
                      ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by month"
              value={txMonth}
              onChange={(e) => setTxMonth(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-xs font-semibold text-[var(--text)]"
            >
              <option value="all">All months</option>
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={txCat}
              onChange={(e) => setTxCat(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-xs font-semibold text-[var(--text)]"
            >
              <option value="all">
                {txType === 'in'
                  ? 'All income categories'
                  : txType === 'out'
                    ? 'All expense categories'
                    : 'All categories'}
              </option>
              {filterCatOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                ref={sRef}
                type="search"
                value={txQuery}
                onChange={(e) => setTxQuery(e.target.value)}
                placeholder="Search title or category..."
                className="min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--budget)] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] pb-2.5 text-xs text-[var(--muted)]">
            <span className="num">{filteredTxns.length} transactions</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenSettingsCategories}
                className="font-semibold text-[var(--budget)] hover:underline"
              >
                Manage / delete categories
              </button>
              <span className="num font-semibold text-[var(--text)]">
                Net{' '}
                {money(
                  filteredTxns.reduce((s, t) => s + (t.type === 'in' ? t.amount : -t.amount), 0)
                )}
              </span>
            </div>
          </div>

          {filteredTxns.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--muted)]">
              No matching transactions. Change filters or tap + to add one.
            </p>
          ) : (
            <div className="divide-y divide-[var(--line-soft)]">
              {filteredTxns.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTxn(t)}
                  className="flex min-h-[60px] w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-[var(--panel-muted)] -mx-2 px-2 rounded-xl"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${catColorClass(
                      t.cat
                    )}`}
                  >
                    {(t.cat || '?').charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[var(--text)]">
                      {t.title || t.cat || 'Transaction'}
                    </div>
                    <div className="truncate text-xs text-[var(--muted)]">
                      {t.cat} · {t.month} · {fmtDate(t.date)}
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
      )}

      {/* SAVINGS GOALS */}
      {route === 'budget-savings' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5">
            <div className="flex flex-wrap items-center gap-5">
              <ProgressRing
                pct={gt.p ? gt.a / gt.p : 0}
                size={112}
                stroke={10}
                color="var(--budget)"
                label={pc(gt.p ? gt.a / gt.p : 0)}
                sublabel="acquired"
              />
              <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-[var(--muted)]">Planned</div>
                  <div className="num font-display text-lg font-bold text-[var(--text)]">
                    {money(gt.p)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--muted)]">Acquired</div>
                  <div className="num font-display text-lg font-bold text-[var(--pos)]">
                    {money(gt.a)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--muted)]">This year</div>
                  <div className="num font-display text-lg font-bold text-[var(--budget)]">
                    {money(gt.y)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--muted)]">Remaining</div>
                  <div className="num font-display text-lg font-bold text-[var(--text)]">
                    {money(gt.d)}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-[var(--text)]">Goals</h3>
            <div className="flex items-center gap-2">
              <label htmlFor="usd-rate" className="text-xs text-[var(--muted)]">
                USD rate (৳)
              </label>
              <input
                id="usd-rate"
                type="number"
                step="0.5"
                value={budget.rate}
                onChange={(e) => onUpdateBudget({ ...budget, rate: Number(e.target.value) || 0 })}
                className="num min-h-[38px] w-20 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2.5 text-xs font-semibold text-[var(--text)]"
              />
              <button
                type="button"
                onClick={addGoal}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[var(--budget)] px-3 text-xs font-semibold text-[var(--budget-ink)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add goal</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {budget.goals.map((g, idx) => {
              const v = goalVals(g, budget.rate);
              const pct = v.p > 0 ? Math.min(1, v.a / v.p) : 0;
              return (
                <article
                  key={g.id || idx}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      aria-label="Goal name"
                      value={g.name}
                      onChange={(e) => updateGoal(idx, { name: e.target.value })}
                      className="font-display min-w-0 flex-1 bg-transparent text-base font-bold text-[var(--text)] focus:outline-none focus:underline"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!g.usd}
                        onChange={(e) => updateGoal(idx, { usd: e.target.checked })}
                        className="h-4 w-4 rounded accent-[var(--budget)]"
                      />
                      USD
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteGoal(idx)}
                      aria-label={`Delete ${g.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--danger)]/10 hover:text-[var(--danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[var(--line-soft)]">
                    <div
                      className="h-full rounded-full bg-[var(--budget)] transition-[width] duration-300"
                      style={{ width: `${Math.round(pct * 100)}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['planned', 'Planned', v.p],
                        ['acquired', 'Acquired', v.a],
                        ['year', 'This year', v.y],
                      ] as const
                    ).map(([field, label, val]) => (
                      <div key={field}>
                        <label className="mb-1 block text-[11px] font-medium text-[var(--muted)]">
                          {label}
                        </label>
                        <input
                          value={g[field]}
                          onChange={(e) => updateGoal(idx, { [field]: e.target.value })}
                          placeholder="0 or 500+200"
                          className="num min-h-[38px] w-full rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-2 text-xs text-[var(--text)] focus:border-[var(--budget)] focus:outline-none"
                        />
                        <div className="num mt-0.5 text-[11px] text-[var(--muted)]">
                          {!isPlainNumber(g[field]) || g.usd ? `= ${money(val)}` : money(val)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <input
                    value={g.note || ''}
                    onChange={(e) => updateGoal(idx, { note: e.target.value })}
                    placeholder="Add a note..."
                    className="min-h-[36px] w-full rounded-lg border border-[var(--line-soft)] bg-transparent px-2.5 text-xs text-[var(--muted)] placeholder:text-[var(--muted)]/70 focus:border-[var(--budget)] focus:text-[var(--text)] focus:outline-none"
                  />
                </article>
              );
            })}
          </div>

          <SavedMoney budget={budget} onUpdateBudget={onUpdateBudget} />
        </div>
      )}

      {/* CUSTOMIZABLE INVESTMENTS */}
      {route === 'budget-investments' && (
        <InvestmentsPanel budget={budget} onUpdateBudget={onUpdateBudget} />
      )}
    </div>
  );
};
