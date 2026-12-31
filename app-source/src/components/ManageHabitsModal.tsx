import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { MONTHS } from '../data/seed';
import { NAMAZ_SUBS, isNamazHabitName, uid } from '../lib/helpers';
import type { HabitItem } from '../types';

interface ManageHabitsModalProps {
  year: number;
  month: number;
  items: HabitItem[];
  onSave: (items: HabitItem[]) => void;
  onClose: () => void;
}

export const ManageHabitsModal: React.FC<ManageHabitsModalProps> = ({
  year,
  month,
  items,
  onSave,
  onClose,
}) => {
  const [list, setList] = useState<HabitItem[]>(() =>
    items.map((h) => ({ ...h, ...(h.subs ? { subs: [...h.subs] } : {}) }))
  );
  const [newName, setNewName] = useState('');
  const [editingSubsId, setEditingSubsId] = useState<string | null>(null);
  const [newSubText, setNewSubText] = useState('');

  const addItem = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const autoSubs = isNamazHabitName(trimmed) ? [...NAMAZ_SUBS] : undefined;
    setList((prev) => [...prev, { id: uid(), name: trimmed, ...(autoSubs ? { subs: autoSubs } : {}) }]);
    setNewName('');
  };

  const addNamazPreset = () => {
    if (list.some((h) => isNamazHabitName(h.name))) return;
    setList((prev) => [...prev, { id: uid(), name: 'Namaj 5 waqt', subs: [...NAMAZ_SUBS] }]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= list.length) return;
    const copy = [...list];
    const tmp = copy[idx];
    copy[idx] = copy[next];
    copy[next] = tmp;
    setList(copy);
  };

  const addSub = (habitId: string) => {
    const s = newSubText.trim();
    if (!s) return;
    setList((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const cur = h.subs || [];
        if (cur.some((x) => x.toLowerCase() === s.toLowerCase())) return h;
        return { ...h, subs: [...cur, s] };
      })
    );
    setNewSubText('');
  };

  const removeSub = (habitId: string, subIdx: number) => {
    setList((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const nextSubs = (h.subs || []).filter((_, i) => i !== subIdx);
        return { ...h, subs: nextSubs };
      })
    );
  };

  const applyNamazSubs = (habitId: string) => {
    setList((prev) =>
      prev.map((h) => (h.id === habitId ? { ...h, subs: [...NAMAZ_SUBS] } : h))
    );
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
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text)]">
              Manage habits &amp; sub-habits
            </h3>
            <p className="text-xs text-[var(--muted)]">
              {MONTHS[month - 1]} {year}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--line-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 border-b border-[var(--line-soft)] px-5 py-3">
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addItem();
                }
              }}
              placeholder="Add a new habit..."
              className="min-h-[42px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-sm text-[var(--text)] focus:border-[var(--habits)] focus:outline-none"
            />
            <button
              type="button"
              onClick={addItem}
              className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-[var(--habits)] px-3.5 text-xs font-semibold text-[var(--habits-ink)]"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </div>
          {!list.some((h) => isNamazHabitName(h.name)) && (
            <button
              type="button"
              onClick={addNamazPreset}
              className="text-xs font-semibold text-[var(--habits)] hover:underline"
            >
              + Quick add Namaj (Fajr, Dhuhr, Asr, Maghrib, Isha)
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
          {list.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--muted)]">No habits in this month.</p>
          ) : (
            list.map((item, idx) => {
              const subsOpen = editingSubsId === item.id;
              const subCount = item.subs?.length || 0;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--line-soft)] bg-[var(--panel-muted)] p-2"
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubsId(subsOpen ? null : item.id);
                        setNewSubText('');
                      }}
                      aria-label="Edit sub-habits"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--text)]"
                    >
                      {subsOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      value={item.name}
                      onChange={(e) => {
                        const copy = [...list];
                        copy[idx] = { ...copy[idx], name: e.target.value };
                        setList(copy);
                      }}
                      aria-label="Habit name"
                      className="min-h-[38px] min-w-0 flex-1 bg-transparent px-1 text-sm font-medium text-[var(--text)] focus:outline-none"
                    />
                    {subCount > 0 && (
                      <span className="num text-[11px] font-medium text-[var(--habits)]">
                        {subCount} sub
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move up"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--panel)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === list.length - 1}
                      aria-label="Move down"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--panel)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setList((prev) => prev.filter((x) => x.id !== item.id))}
                      aria-label={`Remove ${item.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--danger)]/10 hover:text-[var(--danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {!subsOpen && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubsId(item.id);
                        setNewSubText('');
                      }}
                      className="ml-9 mt-1 inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-[var(--habits)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{subCount > 0 ? 'Add or remove sub-habits' : 'Add sub-habit'}</span>
                    </button>
                  )}

                  {subsOpen && (
                    <div className="mt-2 border-t border-[var(--line-soft)] pt-2 pl-2 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[var(--muted)]">
                          Sub-habits
                        </span>
                        <button
                          type="button"
                          onClick={() => applyNamazSubs(item.id)}
                          className="text-[11px] font-semibold text-[var(--habits)] hover:underline"
                        >
                          Use Fajr–Isha preset
                        </button>
                      </div>

                      {subCount > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {(item.subs || []).map((s, sIdx) => (
                            <span
                              key={s + sIdx}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1 text-xs font-medium text-[var(--text)]"
                            >
                              <span>{s}</span>
                              <button
                                type="button"
                                onClick={() => removeSub(item.id, sIdx)}
                                aria-label={`Remove sub-habit ${s}`}
                                className="text-[var(--muted)] hover:text-[var(--danger)]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <input
                          autoFocus
                          value={newSubText}
                          onChange={(e) => setNewSubText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSub(item.id);
                            }
                          }}
                          placeholder="Type any sub-habit name"
                          className="min-h-[36px] flex-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2.5 text-xs text-[var(--text)]"
                        />
                        <button
                          type="button"
                          onClick={() => addSub(item.id)}
                          className="min-h-[36px] rounded-lg bg-[var(--habits)] px-3 text-xs font-semibold text-[var(--habits-ink)]"
                        >
                          Add sub
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-[var(--line-soft)] px-5 py-4 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--line)] text-sm font-semibold text-[var(--text)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const typed = newSubText.trim();
              onSave(
                list
                  .map((h) =>
                    typed && h.id === editingSubsId && !(h.subs || []).some((x) => x.toLowerCase() === typed.toLowerCase())
                      ? { ...h, subs: [...(h.subs || []), typed] }
                      : h
                  )
                  .filter((h) => h.name.trim())
              );
              onClose();
            }}
            className="min-h-[44px] flex-1 rounded-xl bg-[var(--habits)] text-sm font-semibold text-[var(--habits-ink)]"
          >
            Save list
          </button>
        </div>
      </div>
    </div>
  );
};
