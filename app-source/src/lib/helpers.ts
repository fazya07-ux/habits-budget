import { MONTHS, SEED_B, SEED_H } from '../data/seed';
import type {
  BudgetData,
  Goal,
  HabitItem,
  HabitsData,
  Investment,
  InvestmentItem,
  LifeGoal,
  RevisionItem,
  RouteId,
} from '../types';

export const APP_VERSION = '1.8.1';
export const GITHUB_REPO = 'fazya07-ux/habits-budget';

export const ROUTES: RouteId[] = [
  'home',
  'habits',
  'habit-tracker',
  'budget',
  'budget-transactions',
  'budget-savings',
  'budget-investments',
  'goals',
  'brainsync',
];

export const GOAL_UNIT_PRESETS = ['pages', 'hours', 'items'] as const;

/** Days after the learn-date a freshly-logged topic gets scheduled for review. */
export const SR_INTERVAL_DAYS = [1, 3, 7, 16, 35];

export function toISODateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function todayISO(): string {
  return toISODateLocal(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toISODateLocal(d);
}

export function sanitizeBrainSync(raw: unknown): RevisionItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
    .map((r) => ({
      id: typeof r.id === 'string' && r.id ? r.id : uid(),
      title: typeof r.title === 'string' ? r.title : '',
      course: typeof r.course === 'string' ? r.course : 'General',
      date: typeof r.date === 'string' && r.date ? r.date : todayISO(),
      status: r.status === 'done' ? 'done' : 'pending',
      ...(typeof r.note === 'string' && r.note ? { note: r.note } : {}),
    }));
}

/** Builds the spaced-repetition review schedule for a freshly-logged topic. */
export function scheduleRevisions(
  title: string,
  course: string,
  learnedDateISO: string,
  note?: string
): RevisionItem[] {
  return SR_INTERVAL_DAYS.map((n) => ({
    id: uid(),
    title,
    course,
    date: addDaysISO(learnedDateISO, n),
    status: 'pending' as const,
    ...(note ? { note } : {}),
  }));
}

/** The Sunday that starts the week containing this date. */
export function startOfWeekSunday(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() - d.getDay());
  return toISODateLocal(d);
}

/** The 7 days (Sun–Sat) of the week starting on startISO. */
export function weekCells(startISO: string): CalendarCell[] {
  const start = new Date(`${startISO}T00:00:00`);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push({ date: toISODateLocal(d), day: d.getDate(), inMonth: true });
  }
  return cells;
}

export interface CalendarCell {
  date: string;
  day: number;
  inMonth: boolean;
}

/** A Sunday-first month grid, padded with adjacent-month days so every week has 7 cells. */
export function calendarWeeks(year: number, month1: number): CalendarCell[][] {
  const first = new Date(year, month1 - 1, 1);
  const startOffset = first.getDay(); // 0 = Sunday
  const total = daysInMonth(year, month1);
  const cells: CalendarCell[] = [];
  for (let i = startOffset; i > 0; i--) {
    const d = new Date(year, month1 - 1, 1 - i);
    cells.push({ date: toISODateLocal(d), day: d.getDate(), inMonth: false });
  }
  for (let day = 1; day <= total; day++) {
    const d = new Date(year, month1 - 1, day);
    cells.push({ date: toISODateLocal(d), day, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = new Date(`${cells[cells.length - 1].date}T00:00:00`);
    last.setDate(last.getDate() + 1);
    cells.push({ date: toISODateLocal(last), day: last.getDate(), inMonth: false });
  }
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export const UI_KEY = 'hub-2026-ui';
export const LS_THEME = 'hub-2026-theme';
export const LS_LOCAL_CACHE = 'hub-2026-cache';

export const NAMAZ_SUBS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export function isNamazHabitName(name: string): boolean {
  return /namaj|namaz|salah|salat|prayer/i.test(name);
}

export function subCheckKey(habitId: string, subName: string): string {
  return `${habitId}::${subName.trim().toLowerCase()}`;
}

export function getHabitSubs(item: HabitItem): string[] {
  if (Array.isArray(item.subs)) return item.subs;
  // Auto-default Namaj/Namaz habits to the 5 daily prayers seamlessly without breaking old data
  if (isNamazHabitName(item.name)) return NAMAZ_SUBS;
  return [];
}

let uidSeq = 0;
export function uid(): string {
  uidSeq++;
  return 'h' + Date.now().toString(36) + uidSeq.toString(36) + Math.random().toString(36).slice(2, 5);
}

export function monthKey(y: number, m: number): string {
  return `${y}-${m < 10 ? '0' : ''}${m}`;
}

export function daysInMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate();
}

export function clone<T>(o: T): T {
  return JSON.parse(JSON.stringify(o));
}

export function migrateHabits(h: HabitsData): HabitsData {
  const habitsMap: Record<string, HabitItem[]> = {};
  Object.keys(h.habits || {}).forEach((k) => {
    habitsMap[k] = (h.habits[k] || []).map((item) => {
      if (!item.subs && isNamazHabitName(item.name)) {
        return { ...item, subs: [...NAMAZ_SUBS] };
      }
      return item;
    });
  });
  return { ...h, habits: habitsMap };
}

/**
 * Re-attach sub-habits that the device already knows about onto a freshly
 * loaded copy from the cloud. The cloud round-trip can come back without the
 * `subs` field, which would otherwise wipe a habit's sub-habits every time the
 * app syncs (every 20s, on focus, and after any add/delete). Local sub-habits
 * are authoritative here: if an incoming habit carries no `subs` field but a
 * habit with the same id (or, failing that, the same name) on the device has
 * sub-habits, keep them. An explicit empty list on the incoming habit is
 * respected, so clearing all sub-habits still works.
 */
export function mergeHabitSubs(
  incoming: HabitsData,
  existing: HabitsData | null | undefined
): HabitsData {
  if (!existing || !existing.habits) return incoming;
  const habitsMap: Record<string, HabitItem[]> = {};
  Object.keys(incoming.habits || {}).forEach((k) => {
    const prevList = existing.habits[k] || [];
    const byId = new Map(prevList.map((h) => [h.id, h]));
    const byName = new Map(prevList.map((h) => [h.name.trim().toLowerCase(), h]));
    habitsMap[k] = (incoming.habits[k] || []).map((item) => {
      // Incoming already has a subs field (including an intentional []): trust it.
      if (Array.isArray(item.subs)) return item;
      const match = byId.get(item.id) || byName.get(item.name.trim().toLowerCase());
      if (match && Array.isArray(match.subs) && match.subs.length > 0) {
        return { ...item, subs: [...match.subs] };
      }
      return item;
    });
  });
  return { ...incoming, habits: habitsMap };
}

export function legacyInvToItem(inv: Investment): InvestmentItem {
  return {
    id: 'inv-legacy-primary',
    kind: 'sanchaypatra',
    title: inv?.title || 'Sanchaypatra',
    start: inv?.start || '2025-04-16',
    intervalMonths: 3,
    planned: inv?.planned || '',
    pays: Array.isArray(inv?.pays) ? clone(inv.pays) : [],
    note: '',
  };
}

export function migrateBudget(b: BudgetData): BudgetData {
  const next: BudgetData = {
    txns: Array.isArray(b.txns) ? b.txns : [],
    cats: {
      inc: Array.isArray(b.cats?.inc) ? [...b.cats.inc] : [],
      out: Array.isArray(b.cats?.out) ? [...b.cats.out] : [],
    },
    rate: Number.isFinite(+b.rate) ? +b.rate : 120,
    goals: Array.isArray(b.goals) ? b.goals.map((g) => ({ ...g, id: g.id || uid() })) : [],
    inv: b.inv && Array.isArray(b.inv.pays) ? clone(b.inv) : { title: '', start: '', planned: '', pays: [] },
  };
  if (Array.isArray(b.saved)) next.saved = b.saved;
  if (Array.isArray(b.investments) && b.investments.length > 0) {
    next.investments = b.investments.map((item) => ({ ...item, id: item.id || uid() }));
  } else if (next.inv && (next.inv.title || next.inv.pays.length > 0)) {
    next.investments = [legacyInvToItem(next.inv)];
  } else {
    next.investments = [];
  }
  return next;
}

/** Keeps budget.inv synced with the first payout investment for full backward compatibility */
export function syncLegacyInv(b: BudgetData): BudgetData {
  const list = b.investments || [];
  const firstPayout = list.find((i) => i.kind === 'sanchaypatra');
  if (!firstPayout) return { ...b, inv: { title: '', start: '', planned: '', pays: [] } };
  return {
    ...b,
    inv: {
      title: firstPayout.title,
      start: firstPayout.start || '',
      planned: firstPayout.planned || '',
      pays: (firstPayout.pays || []).map((p) => ({ amt: p.amt, got: !!p.got })),
    },
  };
}

export function sanitizeLifeGoals(raw: unknown): LifeGoal[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((g): g is Record<string, unknown> => !!g && typeof g === 'object')
    .map((g) => {
      const out: LifeGoal = {
        id: typeof g.id === 'string' && g.id ? g.id : uid(),
        area: typeof g.area === 'string' ? g.area : '',
        name: typeof g.name === 'string' ? g.name : '',
        unit: typeof g.unit === 'string' && g.unit ? g.unit : 'items',
        target: Number.isFinite(Number(g.target)) ? Number(g.target) : 0,
        progress: Number.isFinite(Number(g.progress)) ? Math.max(0, Number(g.progress)) : 0,
      };
      if (typeof g.due === 'string' && g.due) out.due = g.due;
      if (typeof g.note === 'string' && g.note) out.note = g.note;
      return out;
    });
}

/** Days remaining until a goal's due date (negative once overdue), or null with no due date. */
export function goalDaysLeft(due: string | undefined): number | null {
  if (!due) return null;
  const target = new Date(`${due}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

/** "12 days left" / "due today" / "3 days overdue" text plus whether it's overdue. */
export function goalDueInfo(due: string | undefined): { text: string; overdue: boolean } {
  const days = goalDaysLeft(due);
  if (days === null) return { text: '', overdue: false };
  if (days === 0) return { text: 'due today', overdue: false };
  if (days > 0) return { text: `${days} day${days === 1 ? '' : 's'} left`, overdue: false };
  const over = -days;
  return { text: `${over} day${over === 1 ? '' : 's'} overdue`, overdue: true };
}

function formatPaceNumber(n: number): string {
  if (n >= 10) return Math.round(n).toLocaleString();
  const rounded = Math.round(n * 10) / 10;
  return (rounded > 0 ? rounded : 0.1).toString();
}

/**
 * A plain-language pace suggestion for a goal with a due date, e.g.
 * "~35 pages/day to stay on track". Returns null once the goal is complete,
 * overdue, or has no due date — those states are already communicated by the
 * due-date line itself.
 */
export function goalPaceHint(goal: Pick<LifeGoal, 'target' | 'progress' | 'due' | 'unit'>): string | null {
  const remaining = goal.target - goal.progress;
  if (remaining <= 0 || !goal.due) return null;
  const days = goalDaysLeft(goal.due);
  if (days === null || days < 0) return null;
  const unit = goal.unit || 'items';
  if (days === 0) return `${remaining.toLocaleString()} ${unit} left to hit it today`;
  return `~${formatPaceNumber(remaining / days)} ${unit}/day`;
}

export function seedHabits(): HabitsData {
  const s: HabitsData = { year: 2026, month: 6, habits: {}, checks: {} };
  Object.keys(SEED_H.habits).forEach((k) => {
    s.habits[k] = SEED_H.habits[k].map((n) => ({
      id: uid(),
      name: n,
      ...(isNamazHabitName(n) ? { subs: [...NAMAZ_SUBS] } : {}),
    }));
    const ch = SEED_H.checks[k];
    if (ch) {
      s.checks[k] = {};
      Object.keys(ch).forEach((i) => {
        const target = s.habits[k][+i];
        if (target) {
          s.checks[k][target.id] = ch[i].slice();
        }
      });
    }
  });
  return s;
}

export function seedBudget(): BudgetData {
  const b = clone(SEED_B) as BudgetData;
  return migrateBudget(b);
}

export function validHabits(s: unknown): s is HabitsData {
  if (!s || typeof s !== 'object') return false;
  const x = s as Record<string, unknown>;
  return !!(
    x.habits &&
    typeof x.habits === 'object' &&
    x.checks &&
    typeof x.checks === 'object' &&
    Number.isFinite(Number(x.year)) &&
    Number(x.month) >= 1 &&
    Number(x.month) <= 12
  );
}

export function validBudget(b: unknown): b is BudgetData {
  if (!b || typeof b !== 'object') return false;
  const x = b as Record<string, unknown>;
  const inv = x.inv as Record<string, unknown> | undefined;
  return !!(
    Array.isArray(x.txns) &&
    x.cats &&
    Array.isArray(x.goals) &&
    ((inv && Array.isArray(inv.pays)) || Array.isArray(x.investments))
  );
}

export function ensureMonthHabits(h: HabitsData, y: number, m: number): HabitsData {
  const k = monthKey(y, m);
  if (h.habits[k]) return h;
  const keys = Object.keys(h.habits).sort();
  let src: string | null = null;
  for (let i = keys.length - 1; i >= 0; i--) {
    if (keys[i] < k) {
      src = keys[i];
      break;
    }
  }
  if (!src) {
    for (let i = 0; i < keys.length; i++) {
      if (keys[i] > k) {
        src = keys[i];
        break;
      }
    }
  }
  return {
    ...h,
    habits: {
      ...h.habits,
      [k]: src
        ? h.habits[src].map((item) => ({
            id: uid(),
            name: item.name,
            ...(item.subs ? { subs: [...item.subs] } : {}),
          }))
        : [],
    },
  };
}

export function isCheckOn(h: HabitsData, k: string, hid: string, d: number): boolean {
  const c = h.checks[k];
  return !!(c && c[hid] && c[hid].includes(d));
}

export function isSubCheckOn(
  h: HabitsData,
  k: string,
  hid: string,
  subName: string,
  d: number
): boolean {
  const c = h.checks[k];
  const sk = subCheckKey(hid, subName);
  if (c && c[sk] && c[sk].includes(d)) return true;
  // Backward compatibility: if no sub-checks exist for this day on parent habit yet,
  // treat legacy checked parent day as having all sub-habits checked.
  if (isCheckOn(h, k, hid, d)) {
    const hasAnySubEntryForDay = Object.keys(c || {}).some(
      (key) => key.startsWith(`${hid}::`) && c[key]?.includes(d)
    );
    if (!hasAnySubEntryForDay) return true;
  }
  return false;
}

export function getSubProgress(
  h: HabitsData,
  k: string,
  item: HabitItem,
  d: number
): { done: number; total: number } {
  const subs = getHabitSubs(item);
  if (subs.length === 0) {
    return { done: isCheckOn(h, k, item.id, d) ? 1 : 0, total: 1 };
  }
  const done = subs.filter((s) => isSubCheckOn(h, k, item.id, s, d)).length;
  return { done, total: subs.length };
}

export type HabitCategory = 'spirit' | 'learn' | 'health' | 'craft' | 'rest' | 'grow';

const CATEGORY_KEYWORDS: [HabitCategory, RegExp][] = [
  ['spirit', /namaj|namaz|salah|prayer|quran|tahajjud|dhikr|zikr/i],
  ['learn', /study|exam|course|class|lecture|ca\b|cfa|vocab|learn|homework|assignment/i],
  ['health', /gym|exercise|workout|run|walk|jog|cycle|swim|push.?up|stretch|yoga/i],
  ['craft', /read|book|write|writing|journal|article|blog|draw|practice/i],
  ['rest', /sleep|water|diet|meal|wake|meditat|screen/i],
];

/** What a habit is about, read from its name. Decides its ring color and icon. */
export function habitCategory(name: string): HabitCategory {
  for (const [cat, re] of CATEGORY_KEYWORDS) {
    if (re.test(name)) return cat;
  }
  return 'grow';
}

export function categoryAccentVar(cat: HabitCategory): string {
  if (cat === 'grow') return 'var(--habits)';
  return `var(--cat-${cat})`;
}

export function categorySoftVar(cat: HabitCategory): string {
  if (cat === 'grow') return 'var(--habits-soft)';
  return `var(--cat-${cat}-soft)`;
}

/**
 * Consecutive fully-done days up to `uptoDay`, within the single month already
 * loaded in `h`. Matches the habit by name (ids are regenerated each month),
 * so it only ever looks as far back as data actually present for that name.
 */
export function habitStreakInMonth(
  h: HabitsData,
  y: number,
  m: number,
  habitName: string,
  uptoDay: number
): number {
  const k = monthKey(y, m);
  const list = h.habits[k] || [];
  const item = list.find((x) => x.name === habitName);
  if (!item) return 0;
  let streak = 0;
  for (let d = uptoDay; d >= 1; d--) {
    const p = getSubProgress(h, k, item, d);
    if (p.total > 0 && p.done === p.total) streak++;
    else break;
  }
  return streak;
}

export function pc(x: number): string {
  return `${Math.round(x * 100)}%`;
}

let fmtN: Intl.NumberFormat;
try {
  fmtN = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 });
} catch {
  fmtN = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
}

export function money(n: number): string {
  const rounded = Math.round(+n || 0);
  return `${rounded < 0 ? '−' : ''}৳${fmtN.format(Math.abs(rounded))}`;
}

export function shortMoney(n: number): string {
  const a = Math.abs(n);
  if (a >= 100000) return `${+(n / 100000).toFixed(1)}L`;
  if (a >= 1000) return `${+(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}

export function fmtDate(iso: string): string {
  const p = String(iso || '').split('-');
  if (p.length < 3) return '';
  const mIdx = Math.max(0, Math.min(11, +p[1] - 1));
  return `${+p[2]} ${MONTHS[mIdx].slice(0, 3)} ${p[0]}`;
}

export function isoToday(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

export function monthOfIso(iso: string): string {
  const p = String(iso || '').split('-');
  const idx = Math.max(0, Math.min(11, (+p[1] || 1) - 1));
  return MONTHS[idx];
}

export function addMonthsIso(iso: string, n: number): string {
  const p = String(iso || '').split('-');
  if (p.length < 3) return '';
  const d = new Date(+p[0], +p[1] - 1 + n, +p[2]);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Safe arithmetic expression parser (e.g. "900+510+60" or "2622*12*3") */
export function parseExpr(raw: string | number | null | undefined): number {
  const s = String(raw == null ? '' : raw).replace(/^\s*=/, '').replace(/[,\s]/g, '');
  if (!s) return 0;
  let i = 0;

  function expr(): number {
    let v = term();
    while (i < s.length && (s[i] === '+' || s[i] === '-')) {
      const op = s[i++];
      const t = term();
      v = op === '+' ? v + t : v - t;
    }
    return v;
  }

  function term(): number {
    let v = factor();
    while (i < s.length && (s[i] === '*' || s[i] === '/')) {
      const op = s[i++];
      const f = factor();
      v = op === '*' ? v * f : v / f;
    }
    return v;
  }

  function factor(): number {
    if (s[i] === '-') {
      i++;
      return -factor();
    }
    if (s[i] === '+') {
      i++;
      return factor();
    }
    if (s[i] === '(') {
      i++;
      const v = expr();
      if (s[i] !== ')') throw new Error('paren');
      i++;
      return v;
    }
    const m = /^\d*\.?\d+/.exec(s.slice(i));
    if (!m) throw new Error('num');
    i += m[0].length;
    return parseFloat(m[0]);
  }

  try {
    const v = expr();
    return i === s.length && Number.isFinite(v) ? v : NaN;
  } catch {
    return NaN;
  }
}

export function isPlainNumber(raw: string | null | undefined): boolean {
  return /^\s*=?\s*-?[\d,]*\.?\d*\s*$/.test(String(raw == null ? '' : raw));
}

export interface MonthComputation {
  key: string;
  dim: number;
  has: boolean;
  habits: Array<{
    id: string;
    name: string;
    subs: string[];
    done: number;
    goal: number;
    pct: number;
  }>;
  days: Array<{ day: number; done: number; pct: number }>;
  total: number;
  possible: number;
  pct: number;
}

export function computeMonth(h: HabitsData, y: number, m: number): MonthComputation {
  const k = monthKey(y, m);
  const n = daysInMonth(y, m);
  const hs = h.habits[k];
  const out: MonthComputation = {
    key: k,
    dim: n,
    has: !!hs,
    habits: [],
    days: [],
    total: 0,
    possible: 0,
    pct: 0,
  };
  if (!hs) return out;
  for (let d = 1; d <= n; d++) {
    out.days.push({ day: d, done: 0, pct: 0 });
  }
  hs.forEach((item) => {
    const subs = getHabitSubs(item);
    let done = 0;
    for (let d = 1; d <= n; d++) {
      let dayVal = 0;
      if (subs.length > 0) {
        const p = getSubProgress(h, k, item, d);
        dayVal = p.done / p.total;
      } else {
        dayVal = isCheckOn(h, k, item.id, d) ? 1 : 0;
      }
      done += dayVal;
      out.days[d - 1].done += dayVal;
    }
    out.habits.push({
      id: item.id,
      name: item.name,
      subs,
      done: Math.round(done * 10) / 10,
      goal: n,
      pct: n ? done / n : 0,
    });
    out.total += done;
  });
  out.total = Math.round(out.total * 10) / 10;
  out.possible = hs.length * n;
  out.pct = out.possible ? out.total / out.possible : 0;
  out.days.forEach((x) => {
    x.pct = hs.length ? x.done / hs.length : 0;
  });
  return out;
}

export function computeWeeks(M: MonthComputation) {
  const res: Array<{ n: number; a: number; b: number; done: number; possible: number; pct: number }> = [];
  const nh = M.habits.length;
  for (let w = 0; w < 5; w++) {
    const a = w * 7 + 1;
    const b = Math.min(w * 7 + 7, M.dim);
    if (a > M.dim) break;
    let done = 0;
    for (let d = a; d <= b; d++) {
      done += M.days[d - 1]?.done || 0;
    }
    const possible = nh * (b - a + 1);
    res.push({
      n: w + 1,
      a,
      b,
      done: Math.round(done * 10) / 10,
      possible,
      pct: possible ? done / possible : 0,
    });
  }
  return res;
}

export interface BudgetStats {
  inM: Record<string, number>;
  outM: Record<string, number>;
  inC: Record<string, number>;
  outC: Record<string, number>;
  ti: number;
  to: number;
  net: number;
  last: number;
  avgIn: number;
  avgOut: number;
  rate: number;
}

export function computeBudgetStats(B: BudgetData): BudgetStats {
  const inM: Record<string, number> = {};
  const outM: Record<string, number> = {};
  const inC: Record<string, number> = {};
  const outC: Record<string, number> = {};
  let ti = 0;
  let to = 0;
  let last = 0;
  MONTHS.forEach((m) => {
    inM[m] = 0;
    outM[m] = 0;
  });
  B.txns.forEach((t) => {
    const a = +t.amount || 0;
    const mi = MONTHS.indexOf(t.month as (typeof MONTHS)[number]) + 1;
    if (mi > last) last = mi;
    if (t.type === 'in') {
      ti += a;
      inM[t.month] = (inM[t.month] || 0) + a;
      inC[t.cat] = (inC[t.cat] || 0) + a;
    } else {
      to += a;
      outM[t.month] = (outM[t.month] || 0) + a;
      outC[t.cat] = (outC[t.cat] || 0) + a;
    }
  });
  return {
    inM,
    outM,
    inC,
    outC,
    ti,
    to,
    net: ti - to,
    last,
    avgIn: last ? ti / last : 0,
    avgOut: last ? to / last : 0,
    rate: ti ? (ti - to) / ti : 0,
  };
}

export function goalVals(g: Goal, rate: number) {
  const k = g.usd ? +rate || 0 : 1;
  const f = (s: string) => {
    const v = parseExpr(s);
    return Number.isNaN(v) ? 0 : v;
  };
  const pRaw = parseExpr(g.planned);
  const aRaw = parseExpr(g.acquired);
  const yRaw = parseExpr(g.year);
  const p = f(g.planned) * k;
  const a = f(g.acquired) * k;
  const y = f(g.year) * k;
  return {
    p,
    a,
    y,
    d: p - a,
    bad: Number.isNaN(pRaw) || Number.isNaN(aRaw) || Number.isNaN(yRaw),
  };
}

export function goalTotals(B: BudgetData) {
  let p = 0,
    a = 0,
    y = 0,
    d = 0;
  B.goals.forEach((g) => {
    const v = goalVals(g, B.rate);
    p += v.p;
    a += v.a;
    y += v.y;
    d += v.d;
  });
  return { p, a, y, d };
}

export function invTotals(inv: Investment) {
  const raw = parseExpr(inv.planned);
  const planned = Number.isNaN(raw) ? 0 : raw;
  let got = 0;
  let n = 0;
  (inv.pays || []).forEach((p) => {
    if (p.got) {
      got += +(p.amt ?? 0) || 0;
      n++;
    }
  });
  return { planned, got, n, total: (inv.pays || []).length };
}

export function computeInvestmentItemValue(item: InvestmentItem, defaultUsdRate: number): {
  value: number;
  targetOrCost: number;
  gain: number | null;
  paidCount?: number;
  totalCount?: number;
} {
  if (item.kind === 'sanchaypatra') {
    const raw = parseExpr(item.planned);
    const planned = Number.isNaN(raw) ? 0 : raw;
    let got = 0;
    let paidCount = 0;
    const pays = item.pays || [];
    pays.forEach((p) => {
      if (p.got) {
        got += +(p.amt ?? 0) || 0;
        paidCount++;
      }
    });
    return {
      value: got,
      targetOrCost: planned,
      gain: null,
      paidCount,
      totalCount: pays.length,
    };
  }
  if (item.kind === 'currency') {
    const units = parseExpr(item.amount);
    const safeUnits = Number.isNaN(units) ? 0 : units;
    const r = Number.isFinite(+(item.rate ?? 0)) && +(item.rate ?? 0) > 0 ? +(item.rate ?? 0) : defaultUsdRate;
    const value = safeUnits * r;
    const buyR = +(item.buyRate ?? 0);
    const cost = buyR > 0 ? safeUnits * buyR : 0;
    return {
      value,
      targetOrCost: cost,
      gain: buyR > 0 ? value - cost : null,
    };
  }
  if (item.kind === 'gold') {
    const w = parseExpr(item.weight);
    const safeW = Number.isNaN(w) ? 0 : w;
    const r = +(item.goldRate ?? 0) || 0;
    const value = safeW * r;
    const buyR = +(item.goldBuyRate ?? 0) || 0;
    const cost = buyR > 0 ? safeW * buyR : 0;
    return {
      value,
      targetOrCost: cost,
      gain: buyR > 0 ? value - cost : null,
    };
  }
  // custom
  const q = parseExpr(item.quantity);
  const safeQ = Number.isNaN(q) ? 0 : q;
  const r = +(item.unitRate ?? 0) || 0;
  const value = safeQ * r;
  const p = parseExpr(item.principal);
  const cost = Number.isNaN(p) ? 0 : p;
  return {
    value,
    targetOrCost: cost,
    gain: cost > 0 ? value - cost : null,
  };
}

export function portfolioTotals(B: BudgetData) {
  const list = B.investments && B.investments.length > 0 ? B.investments : B.inv?.title ? [legacyInvToItem(B.inv)] : [];
  let totalValue = 0;
  let totalPlannedOrCost = 0;
  let totalPayoutsReceived = 0;
  let totalPayoutsPlanned = 0;
  list.forEach((item) => {
    const v = computeInvestmentItemValue(item, B.rate);
    totalValue += v.value;
    totalPlannedOrCost += v.targetOrCost;
    if (item.kind === 'sanchaypatra') {
      totalPayoutsReceived += v.value;
      totalPayoutsPlanned += v.targetOrCost;
    }
  });
  return {
    count: list.length,
    totalValue,
    totalPlannedOrCost,
    totalPayoutsReceived,
    totalPayoutsPlanned,
  };
}

const CAT_COLORS = [
  'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
  'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300',
  'bg-blue-500/15 text-blue-700 dark:bg-blue-400/20 dark:text-blue-300',
  'bg-rose-500/15 text-rose-700 dark:bg-rose-400/20 dark:text-rose-300',
  'bg-orange-500/15 text-orange-700 dark:bg-orange-400/20 dark:text-orange-300',
  'bg-violet-500/15 text-violet-700 dark:bg-violet-400/20 dark:text-violet-300',
];

export function catColorClass(name: string): string {
  const s = String(name || '').trim().toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return CAT_COLORS[Math.abs(h) % CAT_COLORS.length];
}

export function greet(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function niceStep(range: number, ticks: number): number {
  const raw = (range || 1) / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = [1, 2, 2.5, 5, 10].find((x) => x * mag >= raw) || 10;
  return f * mag;
}

/** Strict category lists keeping income and expense strictly separated */
export function allCats(B: BudgetData): { inc: string[]; out: string[] } {
  return {
    inc: [...new Set((B.cats.inc || []).filter(Boolean))],
    out: [...new Set((B.cats.out || []).filter(Boolean))],
  };
}

/** Compare semver-like strings like "v.1.1.4" vs "1.2.0" */
export function isNewerVersion(remoteTag: string, localVersion: string): boolean {
  const norm = (s: string) =>
    s
      .replace(/^v\.?/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const a = norm(remoteTag);
  const b = norm(localVersion);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

/** Read-only view of one year's transactions. Never pass the result to a save handler. */
export function forYear(B: BudgetData, year: number): BudgetData {
  return { ...B, txns: B.txns.filter((t) => String(t.date).startsWith(String(year))) };
}

export function txnYears(B: BudgetData): number[] {
  const years = new Set([new Date().getFullYear(), ...B.txns.map((t) => parseInt(t.date, 10))]);
  return [...years].filter(Boolean).sort((a, b) => b - a);
}
