import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  DollarSign,
  Landmark,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  addMonthsIso,
  computeInvestmentItemValue,
  fmtDate,
  isPlainNumber,
  isoToday,
  legacyInvToItem,
  money,
  parseExpr,
  pc,
  portfolioTotals,
  syncLegacyInv,
  uid,
} from '../lib/helpers';
import type { BudgetData, InvestmentItem, InvestmentKind, Payout } from '../types';
import { ProgressRing } from './ProgressRing';

interface InvestmentsPanelProps {
  budget: BudgetData;
  onUpdateBudget: (next: BudgetData) => void;
}

const KIND_META: Record<
  InvestmentKind,
  { label: string; desc: string; icon: React.ComponentType<{ className?: string }>; accent: string }
> = {
  sanchaypatra: {
    label: 'Sanchaypatra / Payouts',
    desc: 'Track quarterly or monthly profit payouts',
    icon: Landmark,
    accent: 'text-[var(--budget)] bg-[var(--budget-soft)]',
  },
  currency: {
    label: 'Foreign Currency',
    desc: 'USD, EUR, GBP, SAR with live custom rate',
    icon: DollarSign,
    accent: 'text-emerald-700 bg-emerald-500/15 dark:text-emerald-300 dark:bg-emerald-400/20',
  },
  gold: {
    label: 'Gold',
    desc: 'Bhori, gram, or ounce with custom gold rate',
    icon: Coins,
    accent: 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-400/20',
  },
  custom: {
    label: 'Custom Investment',
    desc: 'DPS, stocks, land, or any asset with custom units',
    icon: Layers,
    accent: 'text-violet-700 bg-violet-500/15 dark:text-violet-300 dark:bg-violet-400/20',
  },
};

function ord(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

export const InvestmentsPanel: React.FC<InvestmentsPanelProps> = ({ budget, onUpdateBudget }) => {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Market rate in taka for 1 unit of each currency (needs internet)
  const [live, setLive] = useState<Record<string, number>>({});
  useEffect(() => {
    fetch('https://open.er-api.com/v6/latest/USD')
      .then((r) => r.json())
      .then((d) => {
        const bdt = d?.rates?.BDT;
        if (!bdt) return;
        const next: Record<string, number> = {};
        Object.entries(d.rates as Record<string, number>).forEach(([code, v]) => {
          next[code] = Math.round((bdt / v) * 100) / 100;
        });
        setLive(next);
      })
      .catch(() => {});
  }, []);

  const items: InvestmentItem[] = useMemo(() => {
    if (Array.isArray(budget.investments) && budget.investments.length > 0) {
      return budget.investments;
    }
    if (budget.inv && (budget.inv.title || (budget.inv.pays || []).length > 0)) {
      return [legacyInvToItem(budget.inv)];
    }
    return [];
  }, [budget.investments, budget.inv]);

  const totals = useMemo(() => portfolioTotals({ ...budget, investments: items }), [budget, items]);

  const commitList = (nextList: InvestmentItem[]) => {
    const updated = syncLegacyInv({ ...budget, investments: nextList });
    onUpdateBudget(updated);
  };

  const addInvestment = (kind: InvestmentKind) => {
    const id = uid();
    let item: InvestmentItem;
    if (kind === 'sanchaypatra') {
      item = {
        id,
        kind,
        title: 'New Sanchaypatra',
        start: isoToday(),
        intervalMonths: 3,
        planned: '2622*12',
        pays: Array.from({ length: 4 }, () => ({ amt: null, got: false })),
        note: '',
      };
    } else if (kind === 'currency') {
      item = {
        id,
        kind,
        title: 'US Dollar Savings',
        currencyCode: 'USD',
        amount: '100',
        rate: budget.rate || 120,
        buyRate: budget.rate || 120,
        note: '',
      };
    } else if (kind === 'gold') {
      item = {
        id,
        kind,
        title: 'Gold Holdings',
        goldUnit: 'bhori',
        weight: '1',
        goldRate: 145000,
        goldBuyRate: 0,
        note: '',
      };
    } else {
      item = {
        id,
        kind: 'custom',
        title: 'Custom Investment',
        unitLabel: 'Units',
        quantity: '1',
        unitRate: 0,
        principal: '',
        note: '',
      };
    }
    commitList([...items, item]);
    setExpandedIds((prev) => ({ ...prev, [id]: true }));
    setShowAddMenu(false);
  };

  const updateItem = (id: string, patch: Partial<InvestmentItem>) => {
    commitList(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const deleteItem = (id: string) => {
    commitList(items.filter((it) => it.id !== id));
    setConfirmDeleteId(null);
  };

  const updatePayout = (itemId: string, idx: number, patch: Partial<Payout>) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const pays = (item.pays || []).map((p, i) => (i === idx ? { ...p, ...patch } : p));
    updateItem(itemId, { pays });
  };

  const addPayout = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    updateItem(itemId, { pays: [...(item.pays || []), { amt: null, got: false }] });
  };

  const removeLastPayout = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item || !item.pays || item.pays.length <= 1) return;
    updateItem(itemId, { pays: item.pays.slice(0, -1) });
  };

  const isExpanded = (id: string, defaultOpen: boolean) =>
    expandedIds[id] !== undefined ? expandedIds[id] : defaultOpen;

  return (
    <div className="space-y-4">
      {/* Unified Portfolio Summary */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <ProgressRing
              pct={
                totals.totalPayoutsPlanned > 0
                  ? totals.totalPayoutsReceived / totals.totalPayoutsPlanned
                  : totals.totalValue > 0
                    ? 1
                    : 0
              }
              size={96}
              stroke={9}
              color="var(--budget)"
              label={
                totals.totalPayoutsPlanned > 0
                  ? pc(totals.totalPayoutsReceived / totals.totalPayoutsPlanned)
                  : String(totals.count)
              }
              sublabel={totals.totalPayoutsPlanned > 0 ? 'payouts' : 'assets'}
            />
            <div className="space-y-1">
              <div className="text-xs font-medium text-[var(--muted)]">
                Total Portfolio Value · {totals.count} {totals.count === 1 ? 'item' : 'items'}
              </div>
              <div className="num font-display text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
                {money(totals.totalValue)}
              </div>
              {totals.totalPayoutsPlanned > 0 && (
                <div className="num text-xs text-[var(--muted)]">
                  Payouts: {money(totals.totalPayoutsReceived)} / {money(totals.totalPayoutsPlanned)} planned
                </div>
              )}
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--budget)] px-4 text-xs font-semibold text-[var(--budget-ink)] shadow-sm transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              <span>Add investment</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAddMenu ? 'rotate-180' : ''}`} />
            </button>

            {showAddMenu && (
              <div className="absolute left-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-2 shadow-xl sm:left-auto sm:right-0">
                {(['sanchaypatra', 'currency', 'gold', 'custom'] as InvestmentKind[]).map((k) => {
                  const meta = KIND_META[k];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => addInvestment(k)}
                      className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-[var(--panel-muted)]"
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.accent}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text)]">{meta.label}</div>
                        <div className="text-[11px] text-[var(--muted)]">{meta.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Empty State */}
      {items.length === 0 && (
        <section className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] p-8 text-center">
          <p className="text-sm text-[var(--muted)]">
            No investments added yet. Tap <strong>Add investment</strong> to track Sanchaypatra payouts, foreign currency, gold, or anything custom.
          </p>
        </section>
      )}

      {/* Investment Cards */}
      <div className="space-y-4">
        {items.map((item, idx) => {
          const meta = KIND_META[item.kind] || KIND_META.custom;
          const Icon = meta.icon;
          const val = computeInvestmentItemValue(item, budget.rate);
          const open = isExpanded(item.id, idx === 0);
          const interval = Math.max(1, item.intervalMonths || 3);
          const perYear = Math.max(1, Math.round(12 / interval));

          // Group payouts by year for Sanchaypatra
          const pays = item.pays || [];
          const years: Array<{ yearNo: number; rows: Array<{ p: Payout; pIdx: number }> }> = [];
          pays.forEach((p, pIdx) => {
            const yearNo = Math.floor(pIdx / perYear) + 1;
            let grp = years.find((g) => g.yearNo === yearNo);
            if (!grp) {
              grp = { yearNo, rows: [] };
              years.push(grp);
            }
            grp.rows.push({ p, pIdx });
          });

          const nextUnpaid = pays.findIndex((p) => !p.got);
          const nextDate =
            nextUnpaid >= 0 && item.start ? addMonthsIso(item.start, nextUnpaid * interval) : '';

          return (
            <article
              key={item.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] overflow-hidden"
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.accent}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <input
                        value={item.title}
                        onChange={(e) => updateItem(item.id, { title: e.target.value })}
                        aria-label="Investment title"
                        className="font-display min-w-0 flex-1 bg-transparent text-base font-bold text-[var(--text)] focus:outline-none focus:underline"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                      <span>{meta.label}</span>
                      {item.kind === 'sanchaypatra' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="num">
                            {val.paidCount} of {val.totalCount} payouts
                          </span>
                          {nextDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="num">Next {fmtDate(nextDate)}</span>
                            </>
                          )}
                        </>
                      )}
                      {item.kind === 'currency' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="num">
                            1 {item.currencyCode || 'USD'} = {money(item.rate || budget.rate)}
                          </span>
                        </>
                      )}
                      {item.kind === 'gold' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="num">
                            {money(item.goldRate || 0)} / {item.goldUnit || 'bhori'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="num font-display text-lg font-bold text-[var(--text)]">
                      {money(val.value)}
                    </div>
                    {val.gain !== null && (
                      <div
                        className={`num text-[11px] font-semibold ${
                          val.gain >= 0 ? 'text-[var(--pos)]' : 'text-[var(--neg)]'
                        }`}
                      >
                        {val.gain >= 0 ? '+' : ''}
                        {money(val.gain)}
                      </div>
                    )}
                    {item.kind === 'sanchaypatra' && val.targetOrCost > 0 && (
                      <div className="num text-[11px] text-[var(--muted)]">
                        of {money(val.targetOrCost)}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedIds((prev) => ({ ...prev, [item.id]: !open }))}
                    aria-label={open ? 'Collapse details' : 'Expand details'}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] text-[var(--text)]"
                  >
                    {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Quick Progress Bar for Payouts */}
              {item.kind === 'sanchaypatra' && val.targetOrCost > 0 && (
                <div className="px-4 pb-3 sm:px-5">
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--line-soft)]">
                    <div
                      className="h-full rounded-full bg-[var(--budget)] transition-[width] duration-300"
                      style={{
                        width: `${Math.min(100, Math.round((val.value / val.targetOrCost) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Expanded Editable Details */}
              {open && (
                <div className="border-t border-[var(--line-soft)] bg-[var(--panel-muted)]/40 p-4 sm:p-5 space-y-4">
                  {/* SANCHAYPATRA / PAYOUTS */}
                  {item.kind === 'sanchaypatra' && (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                            First payout date
                          </label>
                          <input
                            type="date"
                            value={item.start || ''}
                            onChange={(e) => updateItem(item.id, { start: e.target.value })}
                            className="min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                            Payout every
                          </label>
                          <select
                            value={interval}
                            onChange={(e) =>
                              updateItem(item.id, { intervalMonths: Number(e.target.value) || 3 })
                            }
                            className="min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                          >
                            <option value={1}>1 month (Monthly)</option>
                            <option value={3}>3 months (Quarterly)</option>
                            <option value={6}>6 months (Half-yearly)</option>
                            <option value={12}>12 months (Yearly)</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                            Planned total (৳)
                          </label>
                          <input
                            value={item.planned || ''}
                            onChange={(e) => updateItem(item.id, { planned: e.target.value })}
                            placeholder="2622*12*3"
                            className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                          />
                          {!isPlainNumber(item.planned) && !Number.isNaN(parseExpr(item.planned)) && (
                            <p className="num mt-0.5 text-[11px] text-[var(--muted)]">
                              = {money(parseExpr(item.planned))}
                            </p>
                          )}
                        </div>
                        <div className="flex items-end gap-2">
                          <button
                            type="button"
                            onClick={() => addPayout(item.id)}
                            className="min-h-[42px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--budget)]"
                          >
                            + Payout
                          </button>
                          <button
                            type="button"
                            onClick={() => removeLastPayout(item.id)}
                            disabled={pays.length <= 1}
                            className="min-h-[42px] rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--danger)] disabled:opacity-40"
                          >
                            − Last
                          </button>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {years.map((yr) => (
                          <div key={yr.yearNo}>
                            <div className="mb-2 text-xs font-semibold text-[var(--muted)]">
                              {ord(yr.yearNo)} year
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                              {yr.rows.map(({ p, pIdx }) => {
                                const d = item.start ? addMonthsIso(item.start, pIdx * interval) : '';
                                return (
                                  <div
                                    key={pIdx}
                                    className={`rounded-xl border p-3 transition-colors ${
                                      p.got
                                        ? 'border-[var(--budget)]/50 bg-[var(--budget-soft)]/60'
                                        : 'border-[var(--line)] bg-[var(--panel)]'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="num text-xs font-semibold text-[var(--text)]">
                                        {d ? fmtDate(d) : `Payout ${pIdx + 1}`}
                                      </span>
                                      <span className="text-[11px] text-[var(--muted)]">
                                        Payout {pIdx + 1}
                                      </span>
                                    </div>
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      value={p.amt ?? ''}
                                      onChange={(e) =>
                                        updatePayout(item.id, pIdx, {
                                          amt: e.target.value === '' ? null : Number(e.target.value),
                                        })
                                      }
                                      placeholder="Amount received"
                                      className="num mt-2 min-h-[38px] w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2.5 text-xs text-[var(--text)]"
                                    />
                                    <label className="mt-2 inline-flex min-h-[32px] cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text)]">
                                      <input
                                        type="checkbox"
                                        checked={!!p.got}
                                        onChange={(e) =>
                                          updatePayout(item.id, pIdx, { got: e.target.checked })
                                        }
                                        className="h-4 w-4 rounded accent-[var(--budget)]"
                                      />
                                      <span>Received</span>
                                    </label>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* FOREIGN CURRENCY */}
                  {item.kind === 'currency' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Currency
                        </label>
                        <select
                          value={item.currencyCode || 'USD'}
                          onChange={(e) => updateItem(item.id, { currencyCode: e.target.value })}
                          className="min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        >
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="SAR">SAR (﷼)</option>
                          <option value="AED">AED</option>
                          <option value="CAD">CAD</option>
                          <option value="AUD">AUD</option>
                          <option value="INR">INR (₹)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Amount ({item.currencyCode || 'USD'})
                        </label>
                        <input
                          value={item.amount || ''}
                          onChange={(e) => updateItem(item.id, { amount: e.target.value })}
                          placeholder="e.g. 650+500"
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                        {!isPlainNumber(item.amount) && !Number.isNaN(parseExpr(item.amount)) && (
                          <p className="num mt-0.5 text-[11px] text-[var(--muted)]">
                            = {parseExpr(item.amount)} {item.currencyCode || 'USD'}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Current rate (৳ per 1 {item.currencyCode || 'USD'})
                        </label>
                        <input
                          type="number"
                          step="0.25"
                          value={item.rate ?? budget.rate}
                          onChange={(e) =>
                            updateItem(item.id, { rate: Number(e.target.value) || 0 })
                          }
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                        {live[item.currencyCode || 'USD'] ? (
                          <button
                            type="button"
                            onClick={() => updateItem(item.id, { rate: live[item.currencyCode || 'USD'] })}
                            className="num mt-1 text-left text-[11px] font-semibold text-[var(--budget)] underline"
                          >
                            Market rate ৳{live[item.currencyCode || 'USD']} · use it
                          </button>
                        ) : (
                          <p className="mt-1 text-[11px] text-[var(--muted)]">Market rate unavailable</p>
                        )}
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Buy rate (optional, ৳)
                        </label>
                        <input
                          type="number"
                          step="0.25"
                          value={item.buyRate ?? ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              buyRate: e.target.value === '' ? undefined : Number(e.target.value),
                            })
                          }
                          placeholder="For gain/loss"
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                      </div>
                    </div>
                  )}

                  {/* GOLD */}
                  {item.kind === 'gold' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Unit
                        </label>
                        <select
                          value={item.goldUnit || 'bhori'}
                          onChange={(e) =>
                            updateItem(item.id, {
                              goldUnit: e.target.value as 'bhori' | 'gram' | 'ounce',
                            })
                          }
                          className="min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        >
                          <option value="bhori">Bhori (vori)</option>
                          <option value="gram">Gram (g)</option>
                          <option value="ounce">Troy Ounce (oz)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Weight ({item.goldUnit || 'bhori'})
                        </label>
                        <input
                          value={item.weight || ''}
                          onChange={(e) => updateItem(item.id, { weight: e.target.value })}
                          placeholder="e.g. 1.5+0.5"
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Gold rate (৳ / {item.goldUnit || 'bhori'})
                        </label>
                        <input
                          type="number"
                          value={item.goldRate ?? ''}
                          onChange={(e) =>
                            updateItem(item.id, { goldRate: Number(e.target.value) || 0 })
                          }
                          placeholder="e.g. 145000"
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                        <a
                          href="https://www.bajus.org/gold-price"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 block text-[11px] font-semibold text-[var(--budget)] underline"
                        >
                          Today's BAJUS gold price
                        </a>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Buy rate (optional, ৳)
                        </label>
                        <input
                          type="number"
                          value={item.goldBuyRate ?? ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              goldBuyRate: e.target.value === '' ? undefined : Number(e.target.value),
                            })
                          }
                          placeholder="For gain/loss"
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                      </div>
                    </div>
                  )}

                  {/* CUSTOM */}
                  {item.kind === 'custom' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Unit label
                        </label>
                        <input
                          value={item.unitLabel || ''}
                          onChange={(e) => updateItem(item.id, { unitLabel: e.target.value })}
                          placeholder="Shares, katha, units..."
                          className="min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Quantity ({item.unitLabel || 'units'})
                        </label>
                        <input
                          value={item.quantity || ''}
                          onChange={(e) => updateItem(item.id, { quantity: e.target.value })}
                          placeholder="e.g. 10+5"
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Current rate (৳ / unit)
                        </label>
                        <input
                          type="number"
                          value={item.unitRate ?? ''}
                          onChange={(e) =>
                            updateItem(item.id, { unitRate: Number(e.target.value) || 0 })
                          }
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                          Invested cost (optional, ৳)
                        </label>
                        <input
                          value={item.principal || ''}
                          onChange={(e) => updateItem(item.id, { principal: e.target.value })}
                          placeholder="For gain/loss"
                          className="num min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--text)]"
                        />
                      </div>
                    </div>
                  )}

                  {/* Shared Notes & Delete */}
                  <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line-soft)] pt-3">
                    <input
                      value={item.note || ''}
                      onChange={(e) => updateItem(item.id, { note: e.target.value })}
                      placeholder="Add a note (broker, bank, maturity date...)"
                      className="min-h-[38px] min-w-[200px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs text-[var(--text)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmDeleteId === item.id) {
                          deleteItem(item.id);
                        } else {
                          setConfirmDeleteId(item.id);
                        }
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger)]/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{confirmDeleteId === item.id ? 'Confirm delete' : 'Remove'}</span>
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
