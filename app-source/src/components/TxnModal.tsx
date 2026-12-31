import React, { useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { MONTHS } from '../data/seed';
import {
  allCats,
  isoToday,
  money,
  monthOfIso,
  parseExpr,
  uid,
} from '../lib/helpers';
import type { BudgetData, Txn } from '../types';

const NEW_CAT_VALUE = '__NEW_CATEGORY__';

interface TxnModalProps {
  txn: Txn | null;
  presetType?: 'in' | 'out';
  budget: BudgetData;
  onSave: (txn: Txn, newCat?: string) => void;
  onDelete: (id: string) => void;
  onDeleteCategory: (type: 'in' | 'out', catName: string) => void;
  onClose: () => void;
}

export const TxnModal: React.FC<TxnModalProps> = ({
  txn,
  presetType = 'out',
  budget,
  onSave,
  onDelete,
  onDeleteCategory,
  onClose,
}) => {
  const [type, setType] = useState<'in' | 'out'>(txn?.type || presetType);
  const [amountStr, setAmountStr] = useState(txn ? String(txn.amount) : '');
  const [catSelect, setCatSelect] = useState<string>(txn?.cat || '');
  const [customCat, setCustomCat] = useState('');
  const [date, setDate] = useState(txn?.date || isoToday());
  const [month, setMonth] = useState(txn?.month || monthOfIso(txn?.date || isoToday()));
  const [title, setTitle] = useState(txn?.title || '');
  const [error, setError] = useState('');

  const cats = useMemo(() => allCats(budget), [budget]);
  const catOptions = type === 'in' ? cats.inc : cats.out;
  const parsedAmount = parseExpr(amountStr);

  const isAddingNewCat = catSelect === NEW_CAT_VALUE;
  const activeCat = isAddingNewCat
    ? ''
    : catOptions.includes(catSelect)
      ? catSelect
      : catOptions[0] || '';

  const handleTypeSwitch = (nextType: 'in' | 'out') => {
    setType(nextType);
    setCatSelect('');
    setCustomCat('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amountStr.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid amount greater than 0 (you can type math like 450+120).');
      return;
    }
    if (isAddingNewCat && !customCat.trim()) {
      setError('Type the name of your new category.');
      return;
    }
    const finalCat = isAddingNewCat ? customCat.trim() : activeCat || 'Other';
    const saved: Txn = {
      id: txn?.id || uid(),
      type,
      date: date || isoToday(),
      amount: Math.round(parsedAmount * 100) / 100,
      title: title.trim() || finalCat,
      month,
      cat: finalCat,
    };
    onSave(saved, isAddingNewCat ? finalCat : undefined);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-2xl sm:rounded-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--line)] sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[var(--text)]">
            {txn ? 'Edit transaction' : 'New transaction'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--line-soft)] p-1">
            <button
              type="button"
              onClick={() => handleTypeSwitch('out')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                type === 'out'
                  ? 'bg-[var(--panel)] text-[var(--neg)] shadow-sm'
                  : 'text-[var(--muted)]'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('in')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                type === 'in'
                  ? 'bg-[var(--panel)] text-[var(--pos)] shadow-sm'
                  : 'text-[var(--muted)]'
              }`}
            >
              Income
            </button>
          </div>

          {/* 1. AMOUNT */}
          <div>
            <label
              htmlFor="tx-amt"
              className="mb-1 block text-xs font-semibold text-[var(--muted)]"
            >
              Amount (৳)
            </label>
            <input
              id="tx-amt"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                setError('');
              }}
              placeholder="0 or math like 900+510"
              className="num min-h-[46px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-lg font-bold text-[var(--text)] focus:border-[var(--budget)] focus:outline-none"
            />
            {amountStr.trim() && !Number.isNaN(parsedAmount) && (
              <p className="num mt-1 text-xs text-[var(--muted)]">= {money(parsedAmount)}</p>
            )}
          </div>

          {/* 2. CATEGORY (with "+ Add new category" revealing input box) */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="tx-cat" className="text-xs font-semibold text-[var(--muted)]">
                {type === 'in' ? 'Income category' : 'Expense category'}
              </label>
              {!isAddingNewCat && activeCat && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCategory(type, activeCat);
                    setCatSelect('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Delete category</span>
                </button>
              )}
            </div>
            <select
              id="tx-cat"
              value={isAddingNewCat ? NEW_CAT_VALUE : activeCat}
              onChange={(e) => {
                setCatSelect(e.target.value);
                setError('');
              }}
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-sm text-[var(--text)] focus:border-[var(--budget)] focus:outline-none"
            >
              {catOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={NEW_CAT_VALUE}>+ Add new category...</option>
            </select>

            {isAddingNewCat && (
              <div className="mt-2">
                <input
                  id="tx-newcat"
                  autoFocus
                  value={customCat}
                  onChange={(e) => {
                    setCustomCat(e.target.value);
                    setError('');
                  }}
                  placeholder={`New ${type === 'in' ? 'income' : 'expense'} category name`}
                  className="min-h-[42px] w-full rounded-xl border border-[var(--budget)] bg-[var(--panel)] px-3.5 text-sm text-[var(--text)] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* 3. DATE (+ Budget month) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-date"
                className="mb-1 block text-xs font-semibold text-[var(--muted)]"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (e.target.value) setMonth(monthOfIso(e.target.value));
                }}
                className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-sm text-[var(--text)]"
              />
            </div>

            <div>
              <label
                htmlFor="tx-month"
                className="mb-1 block text-xs font-semibold text-[var(--muted)]"
              >
                Budget month
              </label>
              <select
                id="tx-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-sm text-[var(--text)]"
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4. TITLE */}
          <div>
            <label
              htmlFor="tx-title"
              className="mb-1 block text-xs font-semibold text-[var(--muted)]"
            >
              Title
            </label>
            <input
              id="tx-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Groceries, Client payment"
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] focus:border-[var(--budget)] focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-[var(--danger)]">{error}</p>}
        </div>

        <div className="mt-5 flex items-center gap-2 pb-safe">
          {txn && (
            <button
              type="button"
              onClick={() => onDelete(txn.id)}
              aria-label="Delete transaction"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--line)] text-[var(--danger)] hover:bg-[var(--danger)]/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--line)] text-sm font-semibold text-[var(--text)] hover:bg-[var(--panel-muted)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] flex-1 rounded-xl bg-[var(--budget)] text-sm font-semibold text-[var(--budget-ink)] hover:opacity-90"
          >
            {txn ? 'Save changes' : 'Add'}
          </button>
        </div>
      </form>
    </div>
  );
};
