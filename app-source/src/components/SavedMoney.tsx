import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { money, parseExpr, uid } from '../lib/helpers';
import type { BudgetData } from '../types';

export const SavedMoney: React.FC<{ budget: BudgetData; onUpdateBudget: (next: BudgetData) => void }> = ({
  budget,
  onUpdateBudget,
}) => {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const list = budget.saved || [];
  const total = list.reduce((s, r) => s + (+r.amount || 0), 0);
  const field =
    'min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-sm text-[var(--text)]';

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const y = parseInt(year, 10);
    const a = parseExpr(amount);
    if (!y || !(a > 0)) return;
    onUpdateBudget({ ...budget, saved: [...list, { id: uid(), year: y, title: title.trim(), amount: a }] });
    setTitle('');
    setAmount('');
  };

  return (
    <section className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      <div>
        <h3 className="font-display text-lg font-bold text-[var(--text)]">Saved money</h3>
        <p className="text-xs text-[var(--muted)]">Record only. Not included in goal progress.</p>
      </div>
      <form onSubmit={add} className="grid grid-cols-2 gap-2 sm:grid-cols-[100px_1fr_1fr_auto]">
        <input aria-label="Year" type="number" value={year} onChange={(e) => setYear(e.target.value)} className={field} />
        <input aria-label="Note" placeholder="e.g. Saved from salary" value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
        <input aria-label="Amount" inputMode="decimal" placeholder="Amount, e.g. 2000+100" value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
        <button type="submit" className="min-h-[42px] rounded-xl bg-[var(--budget)] px-4 text-xs font-semibold text-[var(--budget-ink)]">Add</button>
      </form>
      <div className="num text-sm font-semibold text-[var(--text)]">Total recorded: {money(total)}</div>
      {[...list].sort((a, b) => b.year - a.year).map((r) => (
        <div key={r.id} className="flex items-center gap-3 border-t border-[var(--line-soft)] pt-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-[var(--text)]">{r.title || 'Saved'}</div>
            <div className="text-xs text-[var(--muted)]">{r.year}</div>
          </div>
          <span className="num text-sm font-bold text-[var(--pos)]">{money(r.amount)}</span>
          <button
            type="button"
            aria-label={`Delete ${r.title || 'record'}`}
            onClick={() => {
              if (window.confirm('Delete this record?')) onUpdateBudget({ ...budget, saved: list.filter((x) => x.id !== r.id) });
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      {list.length === 0 && <p className="text-xs text-[var(--muted)]">Nothing recorded yet.</p>}
    </section>
  );
};
