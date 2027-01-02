import React, { useMemo, useState } from 'react';
import { Minus, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import { GOAL_UNIT_PRESETS, goalDueInfo, goalPaceHint, uid } from '../lib/helpers';
import type { LifeGoal } from '../types';

function pct(goal: LifeGoal): number {
  if (goal.target <= 0) return 0;
  return Math.max(0, Math.min(1, goal.progress / goal.target));
}

interface GoalEditModalProps {
  goal: LifeGoal | null;
  areas: string[];
  presetArea?: string;
  onSave: (goal: LifeGoal) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

const GoalEditModal: React.FC<GoalEditModalProps> = ({ goal, areas, presetArea, onSave, onDelete, onClose }) => {
  const [name, setName] = useState(goal?.name || '');
  const [area, setArea] = useState(goal?.area || presetArea || '');
  const isPreset = (u: string) => (GOAL_UNIT_PRESETS as readonly string[]).includes(u);
  const [unitChoice, setUnitChoice] = useState<string>(
    goal && !isPreset(goal.unit) ? 'custom' : goal?.unit || 'items'
  );
  const [customUnit, setCustomUnit] = useState(goal && !isPreset(goal.unit) ? goal.unit : '');
  const [target, setTarget] = useState(goal ? String(goal.target) : '');
  const [progress, setProgress] = useState(goal ? String(goal.progress) : '0');
  const [due, setDue] = useState(goal?.due || '');
  const [note, setNote] = useState(goal?.note || '');

  const unit = unitChoice === 'custom' ? customUnit.trim() || 'items' : unitChoice;
  const canSave = name.trim().length > 0 && Number(target) > 0;

  const handleSave = () => {
    if (!canSave) return;
    const next: LifeGoal = {
      id: goal?.id ?? uid(),
      area: area.trim() || 'General',
      name: name.trim(),
      unit,
      target: Number(target) || 0,
      progress: Math.max(0, Number(progress) || 0),
    };
    if (due) next.due = due;
    if (note.trim()) next.note = note.trim();
    onSave(next);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl border border-[var(--line)] bg-[var(--panel)] shadow-2xl sm:rounded-2xl"
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-[var(--line)] sm:hidden" />

        <div className="flex items-center justify-between gap-2 border-b border-[var(--line-soft)] px-5 py-4">
          <h3 className="font-display text-lg font-bold text-[var(--text)]">
            {goal ? 'Edit goal' : 'New goal'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--line-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Goal name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Quran"
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Area / group</label>
            <input
              value={area}
              onChange={(e) => setArea(e.target.value)}
              list="goal-area-options"
              placeholder="General"
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
            />
            <datalist id="goal-area-options">
              {areas.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Measured in</label>
              <select
                value={unitChoice}
                onChange={(e) => setUnitChoice(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
              >
                {GOAL_UNIT_PRESETS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
                <option value="custom">custom…</option>
              </select>
            </div>
            {unitChoice === 'custom' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Unit name</label>
                <input
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  placeholder="e.g. chapters"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Target ({unit})</label>
              <input
                type="number"
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="0"
                className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Progress so far</label>
              <input
                type="number"
                inputMode="decimal"
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                placeholder="0"
                className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Complete by (optional)</label>
            <input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">Note (optional)</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--goals)]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[var(--line-soft)] px-5 py-4 pb-safe">
          {goal && (
            <button
              type="button"
              onClick={() => {
                onDelete(goal.id);
                onClose();
              }}
              aria-label="Delete goal"
              className="flex min-h-[44px] w-11 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--danger)]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--line)] text-sm font-semibold text-[var(--text)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="min-h-[44px] flex-1 rounded-xl bg-[var(--goals)] text-sm font-semibold text-[var(--goals-ink)] disabled:opacity-50"
          >
            {goal ? 'Save' : 'Add goal'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface GoalCardProps {
  goal: LifeGoal;
  onEdit: (goal: LifeGoal) => void;
  onAddProgress: (id: string, delta: number) => void;
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, onEdit, onAddProgress }) => {
  const [amount, setAmount] = useState('');
  const fraction = pct(goal);
  const done = goal.progress >= goal.target && goal.target > 0;
  const due = goalDueInfo(goal.due);
  const pace = goalPaceHint(goal);

  const submitAmount = () => {
    const n = parseFloat(amount);
    if (!Number.isFinite(n) || n === 0) return;
    onAddProgress(goal.id, n);
    setAmount('');
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)] py-4 pl-6 pr-4">
      <div className="absolute inset-y-2 left-2 w-2 rounded-full bg-[var(--goals-soft)]">
        <div
          className="absolute bottom-0 left-0 w-full rounded-full bg-[var(--goals)] transition-[height] duration-300"
          style={{ height: `${Math.round(fraction * 100)}%` }}
        />
      </div>

      <div className="flex items-start justify-between gap-2">
        <h4 className="line-clamp-2 flex-1 text-sm font-semibold text-[var(--text)]">{goal.name}</h4>
        <span
          className={`shrink-0 text-lg font-bold ${done ? 'text-[var(--goals)]' : 'text-[var(--text)]'}`}
        >
          {Math.round(fraction * 100)}%
        </span>
      </div>

      <p className="mt-0.5 text-xs text-[var(--muted)]">
        {goal.progress.toLocaleString()} / {goal.target.toLocaleString()} {goal.unit}
        {done && <span className="ml-1 font-semibold text-[var(--goals)]">· done</span>}
      </p>

      {due.text && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {goal.due && (
            <span className="rounded-full border border-[var(--line)] bg-[var(--panel-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--muted)]">
              Due {goal.due}
            </span>
          )}
          <span
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              due.overdue
                ? 'border-[var(--danger)]/30 bg-[var(--danger)]/10 text-[var(--danger)]'
                : 'border-[var(--line)] bg-[var(--panel-muted)] text-[var(--muted)]'
            }`}
          >
            {due.text}
          </span>
          {pace && (
            <span className="rounded-full border border-[var(--goals)]/25 bg-[var(--goals-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--goals)]">
              {pace}
            </span>
          )}
        </div>
      )}

      {goal.note && <p className="mt-1.5 text-xs text-[var(--muted)]">{goal.note}</p>}

      <div className="mt-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onAddProgress(goal.id, -1)}
          aria-label="Subtract one"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--text)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submitAmount();
            }
          }}
          inputMode="decimal"
          placeholder="add amount"
          className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-2 text-xs text-[var(--text)] outline-none focus:border-[var(--goals)]"
        />
        <button
          type="button"
          onClick={() => onAddProgress(goal.id, 1)}
          aria-label="Add one"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--text)]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={submitAmount}
          disabled={!amount.trim()}
          className="h-8 shrink-0 rounded-lg bg-[var(--goals)] px-2.5 text-xs font-semibold text-[var(--goals-ink)] disabled:opacity-40"
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => onEdit(goal)}
          aria-label="Edit goal"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--line-soft)]"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

interface GoalsViewProps {
  lifeGoals: LifeGoal[];
  onSaveGoal: (goal: LifeGoal) => void;
  onDeleteGoal: (id: string) => void;
  onAddProgress: (id: string, delta: number) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  lifeGoals,
  onSaveGoal,
  onDeleteGoal,
  onAddProgress,
}) => {
  const [modal, setModal] = useState<{ open: boolean; goal: LifeGoal | null }>({
    open: false,
    goal: null,
  });

  const areas = useMemo(() => {
    const seen: string[] = [];
    lifeGoals.forEach((g) => {
      const a = g.area || 'General';
      if (!seen.includes(a)) seen.push(a);
    });
    return seen;
  }, [lifeGoals]);

  const grouped = useMemo(() => {
    const map = new Map<string, LifeGoal[]>();
    lifeGoals.forEach((g) => {
      const a = g.area || 'General';
      if (!map.has(a)) map.set(a, []);
      map.get(a)!.push(g);
    });
    return areas.map((a) => [a, map.get(a) || []] as const);
  }, [areas, lifeGoals]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text)]">Goals</h2>
          <p className="text-xs text-[var(--muted)]">
            {lifeGoals.length === 0
              ? 'Track any long-run target — pages, hours, items.'
              : `${lifeGoals.length} goal${lifeGoals.length === 1 ? '' : 's'} across ${areas.length} area${
                  areas.length === 1 ? '' : 's'
                }`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ open: true, goal: null })}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--goals)] px-3.5 text-xs font-semibold text-[var(--goals-ink)]"
        >
          <Plus className="h-4 w-4" />
          New goal
        </button>
      </div>

      {lifeGoals.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[var(--line)] px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--goals-soft)] text-[var(--goals)]">
            <Target className="h-6 w-6" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--text)]">No goals yet</p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Set a target for anything you're working toward over time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModal({ open: true, goal: null })}
            className="mt-1 min-h-[40px] rounded-xl bg-[var(--goals)] px-4 text-xs font-semibold text-[var(--goals-ink)]"
          >
            Create your first goal
          </button>
        </div>
      ) : (
        grouped.map(([area, goals]) => (
          <section key={area}>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
              <Target className="h-3.5 w-3.5 text-[var(--goals)]" />
              {area}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {goals.map((g) => (
                <GoalCard
                  key={g.id}
                  goal={g}
                  onEdit={(goal) => setModal({ open: true, goal })}
                  onAddProgress={onAddProgress}
                />
              ))}
            </div>
          </section>
        ))
      )}

      {modal.open && (
        <GoalEditModal
          goal={modal.goal}
          areas={areas}
          onSave={onSaveGoal}
          onDelete={onDeleteGoal}
          onClose={() => setModal({ open: false, goal: null })}
        />
      )}
    </div>
  );
};
