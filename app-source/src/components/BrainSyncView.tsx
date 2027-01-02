import React, { useMemo, useState } from 'react';
import { Brain, CalendarDays, Check, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { MONTHS } from '../data/seed';
import { addDaysISO, calendarWeeks, catColorClass, todayISO } from '../lib/helpers';
import type { RevisionItem } from '../types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOT_COLORS = ['bg-amber-500', 'bg-emerald-500', 'bg-blue-500', 'bg-rose-500', 'bg-orange-500', 'bg-violet-500'];

function courseDotClass(name: string): string {
  const s = String(name || '').trim().toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return DOT_COLORS[Math.abs(h) % DOT_COLORS.length];
}

interface AddTopicFormProps {
  courses: string[];
  onAdd: (title: string, course: string) => void;
}

const AddTopicForm: React.FC<AddTopicFormProps> = ({ courses, onAdd }) => {
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');

  const submit = () => {
    const t = title.trim();
    if (!t) return;
    onAdd(t, course.trim() || 'General');
    setTitle('');
    setCourse('');
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text)]">
        <Brain className="h-4 w-4 text-[var(--brain)]" />
        What did you learn today?
      </div>
      <div className="mt-3 space-y-2.5">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          placeholder="Topic — e.g. Quadratic Equations"
          className="min-h-[42px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--brain)]"
        />
        <div className="flex gap-2">
          <input
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
            }}
            list="brainsync-course-options"
            placeholder="Course"
            className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] outline-none focus:border-[var(--brain)]"
          />
          <datalist id="brainsync-course-options">
            {courses.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <button
            type="button"
            onClick={submit}
            disabled={!title.trim()}
            className="min-h-[42px] shrink-0 rounded-xl bg-[var(--brain)] px-4 text-xs font-semibold text-[var(--brain-ink)] disabled:opacity-50"
          >
            Add Topic
          </button>
        </div>
      </div>
    </div>
  );
};

interface ReschedulePopoverState {
  id: string;
  title: string;
}

interface BrainSyncViewProps {
  items: RevisionItem[];
  onAddTopic: (title: string, course: string) => void;
  onMarkDone: (id: string) => void;
  onReschedule: (id: string, newDate: string) => void;
}

export const BrainSyncView: React.FC<BrainSyncViewProps> = ({
  items,
  onAddTopic,
  onMarkDone,
  onReschedule,
}) => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [reschedule, setReschedule] = useState<ReschedulePopoverState | null>(null);
  const [customDate, setCustomDate] = useState('');
  const today = todayISO();

  const courses = useMemo(() => {
    const seen: string[] = [];
    items.forEach((it) => {
      if (!seen.includes(it.course)) seen.push(it.course);
    });
    return seen;
  }, [items]);

  const pendingByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    items.forEach((it) => {
      if (it.status !== 'pending') return;
      const list = map.get(it.date) || [];
      if (!list.includes(it.course)) list.push(it.course);
      map.set(it.date, list);
    });
    return map;
  }, [items]);

  const dueItems = useMemo(
    () =>
      items
        .filter((it) => it.status === 'pending' && it.date <= today)
        .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.course.localeCompare(b.course))),
    [items, today]
  );

  const weeks = useMemo(() => calendarWeeks(year, month), [year, month]);

  const goMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };

  const openReschedule = (item: RevisionItem) => setReschedule({ id: item.id, title: `${item.title} · ${item.course}` });
  const closeReschedule = () => {
    setReschedule(null);
    setCustomDate('');
  };
  const applyReschedule = (date: string) => {
    if (!reschedule) return;
    onReschedule(reschedule.id, date);
    closeReschedule();
  };

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[1fr_320px] lg:items-start lg:gap-4 lg:space-y-0">
      {/* Calendar */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3.5 sm:p-4 lg:order-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text)]">
            <CalendarDays className="h-4 w-4 text-[var(--brain)]" />
            Calendar
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goMonth(-1)}
              aria-label="Previous month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--text)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="num min-w-[94px] text-center text-xs font-semibold text-[var(--text)]">
              {MONTHS[month - 1]} {year}
            </span>
            <button
              type="button"
              onClick={() => goMonth(1)}
              aria-label="Next month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--text)]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-1.5">
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              className="pb-1 text-center text-[9px] font-semibold uppercase tracking-wide text-[var(--muted)] sm:text-[10px]"
            >
              {w}
            </div>
          ))}
          {weeks.flatMap((week, wi) =>
            week.map((cell) => {
              const dayCourses = pendingByDate.get(cell.date) || [];
              const shown = dayCourses.slice(0, 2);
              const extra = dayCourses.length - shown.length;
              const isToday = cell.date === today;
              return (
                <div
                  key={cell.date}
                  className={`flex min-h-[58px] flex-col gap-0.5 rounded-lg border p-1 sm:min-h-[80px] sm:p-1.5 ${
                    cell.inMonth
                      ? 'border-[var(--line-soft)] bg-[var(--panel)]'
                      : 'border-transparent bg-[var(--panel-muted)]/40'
                  } ${isToday ? 'ring-2 ring-inset ring-[var(--brain)]' : ''}`}
                >
                  <span
                    className={`num text-[10px] font-semibold ${
                      cell.inMonth ? 'text-[var(--text)]' : 'text-[var(--muted)]/50'
                    }`}
                  >
                    {cell.day}
                  </span>

                  {/* Mobile: compact dots to avoid clipped/overlapping pill text at narrow widths */}
                  {shown.length > 0 && (
                    <div className="flex flex-wrap items-center gap-0.5 sm:hidden">
                      {shown.map((c) => (
                        <span key={c} className={`h-1.5 w-1.5 shrink-0 rounded-full ${courseDotClass(c)}`} />
                      ))}
                      {extra > 0 && <span className="text-[8px] font-semibold text-[var(--muted)]">+{extra}</span>}
                    </div>
                  )}

                  {/* Desktop/tablet: readable pills, one per course, capped + overflow badge */}
                  <div className="hidden flex-col gap-0.5 sm:flex">
                    {shown.map((c) => (
                      <span
                        key={c}
                        className={`block truncate rounded px-1 py-0.5 text-[9px] font-semibold leading-tight ${catColorClass(
                          c
                        )}`}
                      >
                        Revise {c}
                      </span>
                    ))}
                    {extra > 0 && (
                      <span className="text-[9px] font-semibold text-[var(--muted)]">+{extra} more</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="space-y-4 lg:order-2">
        <AddTopicForm courses={courses} onAdd={onAddTopic} />

        {/* What to Revise Today */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text)]">
            <RotateCcw className="h-4 w-4 text-[var(--brain)]" />
            What to Revise Today
          </div>

          {dueItems.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--muted)]">Nothing due — you're all caught up.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {dueItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--line-soft)] bg-[var(--panel-muted)] p-2.5"
                >
                  <div className="flex items-start gap-2">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${courseDotClass(item.course)}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--text)]">{item.title}</p>
                      <p className="truncate text-[11px] text-[var(--muted)]">{item.course}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onMarkDone(item.id)}
                      className="inline-flex min-h-[32px] flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--pos)] px-2 text-[11px] font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Revised
                    </button>
                    <button
                      type="button"
                      onClick={() => openReschedule(item)}
                      className="inline-flex min-h-[32px] flex-1 items-center justify-center gap-1 rounded-lg border border-[var(--danger)]/40 px-2 text-[11px] font-semibold text-[var(--danger)]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Not Revised
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {reschedule && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={closeReschedule}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-[var(--text)]">Reschedule revision</h4>
              <button
                type="button"
                onClick={closeReschedule}
                aria-label="Close"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--line-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-0.5 truncate text-xs text-[var(--muted)]">{reschedule.title}</p>

            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => applyReschedule(addDaysISO(today, 1))}
                className="rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-1.5 py-2 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--brain)]"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => applyReschedule(addDaysISO(today, 3))}
                className="rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-1.5 py-2 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--brain)]"
              >
                In 3 Days
              </button>
              <button
                type="button"
                onClick={() => applyReschedule(addDaysISO(today, 7))}
                className="rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-1.5 py-2 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--brain)]"
              >
                Next Week
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--brain)]"
              />
              <button
                type="button"
                onClick={() => customDate && applyReschedule(customDate)}
                disabled={!customDate}
                className="min-h-[38px] shrink-0 rounded-lg bg-[var(--brain)] px-3 text-xs font-semibold text-[var(--brain-ink)] disabled:opacity-50"
              >
                Set
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
