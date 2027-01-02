import { useCallback, useEffect, useRef, useState } from 'react';
import { Brain, CheckSquare, Home, Loader2, Plus, RotateCw, Save, Settings, Target, Wallet } from 'lucide-react';
import { BudgetView } from './components/BudgetView';
import { BrainSyncView } from './components/BrainSyncView';
import { BrandMark } from './components/BrandMark';
import { GoalsView } from './components/GoalsView';
import { GraffitiOverlay } from './components/GraffitiOverlay';
import { HabitsView } from './components/HabitsView';
import { HomeView } from './components/HomeView';
import { LoginScreen } from './components/LoginScreen';
import { ManageHabitsModal } from './components/ManageHabitsModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { TxnModal } from './components/TxnModal';
import { UpdateBanner } from './components/UpdateBanner';
import { useAppUpdate } from './hooks/useAppUpdate';
import { useTheme } from './hooks/useTheme';
import {
  LS_LOCAL_CACHE,
  ROUTES,
  UI_KEY,
  ensureMonthHabits,
  isSubCheckOn,
  mergeHabitSubs,
  migrateBudget,
  migrateHabits,
  monthKey,
  sanitizeBrainSync,
  sanitizeLifeGoals,
  scheduleRevisions,
  seedBudget,
  seedHabits,
  subCheckKey,
  todayISO,
} from './lib/helpers';
import { supabase } from './lib/supabase';
import type {
  AppStore,
  BudgetData,
  HabitItem,
  HabitsData,
  LifeGoal,
  RevisionItem,
  RouteId,
  Txn,
} from './types';

function readInitialUI(): { route: RouteId; year?: number; month?: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(UI_KEY) || '{}');
    return {
      route: ROUTES.includes(raw.route) ? raw.route : 'home',
      // Always open on the current month
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
    };
  } catch {
    return { route: 'home', year: new Date().getFullYear(), month: new Date().getMonth() + 1 };
  }
}

export default function App() {
  const { mode: theme, setMode: setTheme } = useTheme();
  const updater = useAppUpdate();
  const [authReady, setAuthReady] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [loginMessage, setLoginMessage] = useState('');

  const [store, setStore] = useState<AppStore>(() => {
    const ui = readInitialUI();
    const h = seedHabits();
    if (ui.year) h.year = ui.year;
    if (ui.month) h.month = ui.month;
    return {
      app: 'hub',
      v: 2,
      route: ui.route,
      name: '',
      habits: migrateHabits(ensureMonthHabits(h, h.year, h.month)),
      budget: seedBudget(),
      lifeGoals: [],
      brainSync: [],
    };
  });

  const [txnModal, setTxnModal] = useState<{
    open: boolean;
    txn: Txn | null;
    presetType?: 'in' | 'out';
  }>({ open: false, txn: null });
  const [manageOpen, setManageOpen] = useState(false);
  const [settingsState, setSettingsState] = useState<{
    open: boolean;
    section: 'general' | 'categories' | 'mobile' | 'backup';
  }>({ open: false, section: 'general' });
  const [toast, setToast] = useState<string | null>(null);
  const [manualSaving, setManualSaving] = useState(false);

  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const storeRef = useRef(store);
  storeRef.current = store;
  const savingRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const persistLocalCache = (next: AppStore) => {
    try {
      localStorage.setItem(
        UI_KEY,
        JSON.stringify({ route: next.route, year: next.habits.year, month: next.habits.month })
      );
      localStorage.setItem(LS_LOCAL_CACHE, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const pushNow = useCallback(
    (snapshot: AppStore, activeUser: { id: string } | null, isRO: boolean) => {
      if (!activeUser || isRO) return Promise.resolve(false);
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      const next = pushChainRef.current.then(async () => {
        savingRef.current = true;
        const { saved, ...budgetOnly } = snapshot.budget;
        const p = {
          name: snapshot.name || '',
          habits: snapshot.habits.habits,
          checks: snapshot.habits.checks,
          budget: budgetOnly,
          goals: snapshot.lifeGoals || [],
          brainSync: snapshot.brainSync || [],
        };
        const { error } = await supabase.rpc('save_all', { p });
        if (error) {
          showToast(`Not saved: ${error.message}`);
          return false;
        }
        // Saved money lives in its own table; only write it once it has been loaded.
        if (Array.isArray(saved)) {
          const res = await supabase.rpc('save_saved', { p: saved });
          if (res.error) {
            showToast(`Not saved: ${res.error.message}`);
            return false;
          }
        }
        return true;
      }).finally(() => {
        // Only clear once nothing newer is waiting to be saved.
        if (!pushTimerRef.current) savingRef.current = false;
      });
      pushChainRef.current = next;
      return next;
    },
    [showToast]
  );

  const queueCloudSave = useCallback(
    (snapshot: AppStore) => {
      persistLocalCache(snapshot);
      if (!user || readOnly) return;
      // Mark the change as pending the instant it happens, not only once the
      // debounced network call actually starts — closes the race where a
      // background sync could land in that gap and overwrite it.
      savingRef.current = true;
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      pushTimerRef.current = setTimeout(() => {
        void pushNow(storeRef.current, user, readOnly);
      }, 400);
    },
    [pushNow, readOnly, user]
  );

  const loadCloudData = useCallback(
    async (signedUser: { id: string; email?: string }) => {
      setUser(signedUser);
      setLoadingCloud(true);
      setReadOnly(false);
      const ui = readInitialUI();
      const curYear = ui.year || storeRef.current.habits.year;
      const curMonth = ui.month || storeRef.current.habits.month;

      try {
        const { data, error } = await supabase.rpc('load_all');
        if (error) throw error;
        if (!data || !data.seeded) {
          const initialHabits = migrateHabits(
            ensureMonthHabits(
              { ...seedHabits(), year: curYear, month: curMonth },
              curYear,
              curMonth
            )
          );
          const initial: AppStore = {
            app: 'hub',
            v: 2,
            route: ui.route,
            name: '',
            habits: initialHabits,
            budget: seedBudget(),
            lifeGoals: [],
            brainSync: [],
          };
          setStore(initial);
          persistLocalCache(initial);
          const ok = await pushNow(initial, signedUser, false);
          if (!ok) setReadOnly(true);
        } else {
          // Seamless non-destructive migration preserving ALL existing Supabase data!
          // Keep any sub-habits this device already knows about, in case the
          // cloud copy comes back without them.
          let cachedHabits: HabitsData | null = null;
          try {
            const cached = JSON.parse(localStorage.getItem(LS_LOCAL_CACHE) || 'null');
            if (cached && cached.habits) cachedHabits = cached.habits as HabitsData;
          } catch {
            // ignore unreadable cache
          }
          const loadedHabits = mergeHabitSubs(
            migrateHabits(
              ensureMonthHabits(
                {
                  year: curYear,
                  month: curMonth,
                  habits: data.habits || {},
                  checks: data.checks || {},
                },
                curYear,
                curMonth
              )
            ),
            cachedHabits
          );
          const loadedBudget = migrateBudget(data.budget as BudgetData);
          const savedRes = await supabase.rpc('load_saved');
          if (savedRes.error) throw savedRes.error;
          loadedBudget.saved = savedRes.data || [];
          const next: AppStore = {
            app: 'hub',
            v: 2,
            route: ui.route,
            name: data.name || '',
            habits: loadedHabits,
            budget: loadedBudget,
            lifeGoals: sanitizeLifeGoals(data.goals),
            brainSync: sanitizeBrainSync(data.brainSync),
          };
          setStore(next);
          persistLocalCache(next);
        }
      } catch {
        try {
          const cached = JSON.parse(localStorage.getItem(LS_LOCAL_CACHE) || 'null');
          if (cached && cached.app === 'hub') {
            setStore({
              ...cached,
              habits: migrateHabits(cached.habits),
              budget: migrateBudget(cached.budget),
              lifeGoals: sanitizeLifeGoals(cached.lifeGoals),
              brainSync: sanitizeBrainSync(cached.brainSync),
            });
          }
        } catch {
          // ignore
        }
        setReadOnly(true);
        showToast('Could not reach cloud. Showing cached copy.');
      } finally {
        setLoadingCloud(false);
        setAuthReady(true);
      }
    },
    [pushNow, showToast]
  );

  // Quietly pick up changes made from another device or browser tab: no
  // full-screen loader, and skipped while a local edit is still being saved
  // so it can never overwrite a save that is in flight.
  const syncFromCloud = useCallback(async () => {
    if (!user || readOnly || savingRef.current) return;
    try {
      const [{ data, error }, savedRes] = await Promise.all([
        supabase.rpc('load_all'),
        supabase.rpc('load_saved'),
      ]);
      if (error || !data || !data.seeded || savingRef.current) return;
      setStore((prev) => {
        const curYear = prev.habits.year;
        const curMonth = prev.habits.month;
        const loadedHabits = mergeHabitSubs(
          migrateHabits(
            ensureMonthHabits(
              { year: curYear, month: curMonth, habits: data.habits || {}, checks: data.checks || {} },
              curYear,
              curMonth
            )
          ),
          prev.habits
        );
        const loadedBudget = migrateBudget(data.budget as BudgetData);
        if (!savedRes.error) loadedBudget.saved = savedRes.data || [];
        const next: AppStore = {
          ...prev,
          name: data.name ?? prev.name,
          habits: loadedHabits,
          budget: loadedBudget,
          lifeGoals: sanitizeLifeGoals(data.goals),
          brainSync: sanitizeBrainSync(data.brainSync),
        };
        persistLocalCache(next);
        return next;
      });
    } catch {
      // Transient network error: keep showing what's already on screen.
    }
  }, [user, readOnly]);

  useEffect(() => {
    if (!user || readOnly) return;
    const id = setInterval(() => void syncFromCloud(), 20000);
    const onWake = () => {
      if (!document.hidden) void syncFromCloud();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
    };
  }, [user, readOnly, syncFromCloud]);

  // Initial session check
  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data.session?.user) {
          void loadCloudData({ id: data.session.user.id, email: data.session.user.email });
        } else {
          setAuthReady(true);
        }
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, [loadCloudData]);

  // Keyboard shortcuts: N = add txn, / = search txns
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!user || txnModal.open || manageOpen || settingsState.open) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setTxnModal({ open: true, txn: null, presetType: 'out' });
      } else if (e.key === '/') {
        e.preventDefault();
        setStore((prev) => {
          const next = { ...prev, route: 'budget-transactions' as RouteId };
          persistLocalCache(next);
          return next;
        });
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [manageOpen, settingsState.open, txnModal.open, user]);

  const navigate = (route: RouteId) => {
    setStore((prev) => {
      const next = { ...prev, route };
      persistLocalCache(next);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleHabit = (monthK: string, habitId: string, day: number) => {
    setStore((prev) => {
      const monthChecks = { ...(prev.habits.checks[monthK] || {}) };
      const curArr = monthChecks[habitId] ? [...monthChecks[habitId]] : [];
      const idx = curArr.indexOf(day);
      if (idx > -1) curArr.splice(idx, 1);
      else curArr.push(day);
      monthChecks[habitId] = curArr;
      const next: AppStore = {
        ...prev,
        habits: {
          ...prev.habits,
          checks: {
            ...prev.habits.checks,
            [monthK]: monthChecks,
          },
        },
      };
      queueCloudSave(next);
      return next;
    });
  };

  const handleToggleSubHabit = (
    monthK: string,
    habitId: string,
    subName: string,
    day: number,
    allSubs: string[]
  ) => {
    setStore((prev) => {
      const monthChecks = { ...(prev.habits.checks[monthK] || {}) };
      const hasExplicitAny = allSubs.some((s) => {
        const arr = monthChecks[subCheckKey(habitId, s)];
        return arr && arr.includes(day);
      });
      const legacyParentOn = !!(monthChecks[habitId] && monthChecks[habitId].includes(day));

      // Materialize legacy checked parent day into individual sub-checks before toggling
      if (legacyParentOn && !hasExplicitAny) {
        allSubs.forEach((s) => {
          const sk = subCheckKey(habitId, s);
          const arr = monthChecks[sk] ? [...monthChecks[sk]] : [];
          if (!arr.includes(day)) arr.push(day);
          monthChecks[sk] = arr;
        });
      }

      const targetKey = subCheckKey(habitId, subName);
      const curArr = monthChecks[targetKey] ? [...monthChecks[targetKey]] : [];
      const isNowOn = !isSubCheckOn(prev.habits, monthK, habitId, subName, day);

      if (isNowOn) {
        if (!curArr.includes(day)) curArr.push(day);
      } else {
        const idx = curArr.indexOf(day);
        if (idx > -1) curArr.splice(idx, 1);
      }
      monthChecks[targetKey] = curArr;

      // Sync parent day check based on whether all sub-habits are done
      const allDone = allSubs.every((s) => {
        const arr = monthChecks[subCheckKey(habitId, s)];
        return !!(arr && arr.includes(day));
      });
      const parentArr = monthChecks[habitId] ? [...monthChecks[habitId]] : [];
      const pIdx = parentArr.indexOf(day);
      if (allDone && pIdx === -1) parentArr.push(day);
      else if (!allDone && pIdx > -1) parentArr.splice(pIdx, 1);
      monthChecks[habitId] = parentArr;

      const next: AppStore = {
        ...prev,
        habits: {
          ...prev.habits,
          checks: {
            ...prev.habits.checks,
            [monthK]: monthChecks,
          },
        },
      };
      queueCloudSave(next);
      return next;
    });
  };

  const handleChangeMonth = (year: number, month: number) => {
    setStore((prev) => {
      const updated = ensureMonthHabits({ ...prev.habits, year, month }, year, month);
      const next: AppStore = { ...prev, habits: updated };
      queueCloudSave(next);
      return next;
    });
  };

  const handleSaveHabitsList = (items: HabitItem[]) => {
    const k = monthKey(store.habits.year, store.habits.month);
    setStore((prev) => {
      const next: AppStore = {
        ...prev,
        habits: {
          ...prev.habits,
          habits: {
            ...prev.habits.habits,
            [k]: items,
          },
        },
      };
      queueCloudSave(next);
      return next;
    });
    showToast('Habits updated');
  };

  const handleSaveTxn = (txn: Txn, newCat?: string) => {
    setStore((prev) => {
      const exists = prev.budget.txns.some((t) => t.id === txn.id);
      const txns = exists
        ? prev.budget.txns.map((t) => (t.id === txn.id ? txn : t))
        : [txn, ...prev.budget.txns];
      let cats = prev.budget.cats;
      if (newCat) {
        const key = txn.type === 'in' ? 'inc' : 'out';
        if (!cats[key].includes(newCat)) {
          cats = { ...cats, [key]: [...cats[key], newCat] };
        }
      }
      const next: AppStore = {
        ...prev,
        budget: { ...prev.budget, txns, cats },
      };
      queueCloudSave(next);
      return next;
    });
    setTxnModal({ open: false, txn: null });
    showToast('Transaction saved');
  };

  const handleDeleteTxn = (id: string) => {
    setStore((prev) => {
      const next: AppStore = {
        ...prev,
        budget: {
          ...prev.budget,
          txns: prev.budget.txns.filter((t) => t.id !== id),
        },
      };
      queueCloudSave(next);
      return next;
    });
    setTxnModal({ open: false, txn: null });
    showToast('Transaction deleted');
  };

  const handleAddCategory = (type: 'in' | 'out', name: string) => {
    const key = type === 'in' ? 'inc' : 'out';
    setStore((prev) => {
      if (prev.budget.cats[key].some((c) => c.toLowerCase() === name.toLowerCase())) {
        return prev;
      }
      const next: AppStore = {
        ...prev,
        budget: {
          ...prev.budget,
          cats: {
            ...prev.budget.cats,
            [key]: [...prev.budget.cats[key], name],
          },
        },
      };
      queueCloudSave(next);
      return next;
    });
    showToast(`Added "${name}"`);
  };

  const handleDeleteCategory = (type: 'in' | 'out', name: string) => {
    const key = type === 'in' ? 'inc' : 'out';
    setStore((prev) => {
      const next: AppStore = {
        ...prev,
        budget: {
          ...prev.budget,
          cats: {
            ...prev.budget.cats,
            [key]: prev.budget.cats[key].filter((c) => c !== name),
          },
        },
      };
      queueCloudSave(next);
      return next;
    });
    showToast(`Removed category "${name}"`);
  };

  const handleUpdateBudget = (budget: BudgetData) => {
    setStore((prev) => {
      const next: AppStore = { ...prev, budget };
      queueCloudSave(next);
      return next;
    });
  };

  const handleSaveGoal = (goal: LifeGoal) => {
    setStore((prev) => {
      const exists = prev.lifeGoals.some((g) => g.id === goal.id);
      const lifeGoals = exists
        ? prev.lifeGoals.map((g) => (g.id === goal.id ? goal : g))
        : [...prev.lifeGoals, goal];
      const next: AppStore = { ...prev, lifeGoals };
      queueCloudSave(next);
      return next;
    });
    showToast(`Saved "${goal.name}"`);
  };

  const handleDeleteGoal = (id: string) => {
    setStore((prev) => {
      const next: AppStore = { ...prev, lifeGoals: prev.lifeGoals.filter((g) => g.id !== id) };
      queueCloudSave(next);
      return next;
    });
    showToast('Goal deleted');
  };

  const handleAddGoalProgress = (id: string, delta: number) => {
    setStore((prev) => {
      const next: AppStore = {
        ...prev,
        lifeGoals: prev.lifeGoals.map((g) =>
          g.id === id ? { ...g, progress: Math.max(0, g.progress + delta) } : g
        ),
      };
      queueCloudSave(next);
      return next;
    });
  };

  const handleAddTopic = (title: string, course: string, note?: string) => {
    setStore((prev) => {
      const scheduled = scheduleRevisions(title, course, todayISO(), note);
      const next: AppStore = { ...prev, brainSync: [...prev.brainSync, ...scheduled] };
      queueCloudSave(next);
      return next;
    });
    showToast(`Scheduled revisions for "${title}"`);
  };

  const handleMarkRevisionDone = (id: string) => {
    setStore((prev) => {
      const next: AppStore = {
        ...prev,
        brainSync: prev.brainSync.map((r) => (r.id === id ? { ...r, status: 'done' as const } : r)),
      };
      queueCloudSave(next);
      return next;
    });
  };

  const handleRescheduleRevision = (id: string, newDate: string) => {
    setStore((prev) => {
      const next: AppStore = {
        ...prev,
        brainSync: prev.brainSync.map((r) => (r.id === id ? { ...r, date: newDate } : r)),
      };
      queueCloudSave(next);
      return next;
    });
  };

  const handleRestore = (habits: HabitsData, budget?: BudgetData) => {
    setStore((prev) => {
      const next: AppStore = {
        ...prev,
        habits: migrateHabits(ensureMonthHabits(habits, habits.year, habits.month)),
        budget: budget
          ? { ...migrateBudget(budget), saved: budget.saved ?? prev.budget.saved }
          : prev.budget,
      };
      queueCloudSave(next);
      return next;
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSettingsState({ open: false, section: 'general' });
    setLoginMessage('');
  };

  const activeSection: 'home' | 'budget' | 'habits' | 'goals' | 'brainsync' = store.route.startsWith(
    'budget'
  )
    ? 'budget'
    : store.route.startsWith('habit')
      ? 'habits'
      : store.route === 'goals'
        ? 'goals'
        : store.route === 'brainsync'
          ? 'brainsync'
          : 'home';

  if (!authReady || loadingCloud) {
    return <SplashScreen label={loadingCloud ? 'Loading your workspace…' : undefined} />;
  }

  if (!user) {
    return (
      <>
        <LoginScreen onSignedIn={loadCloudData} initialMessage={loginMessage} />
        <OfflineIndicator />
      </>
    );
  }

  const currentMonthKey = monthKey(store.habits.year, store.habits.month);

  const handleManualSave = async () => {
    if (readOnly || manualSaving) return;
    setManualSaving(true);
    const ok = await pushNow(storeRef.current, user, readOnly);
    setManualSaving(false);
    showToast(ok ? 'Saved' : 'Could not save — check your connection');
  };

  const handleManualReload = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-12">
      {/* Compact Sticky Top Bar — Order: Home -> Budget -> Habits */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <BrandMark size={32} />
            <span className="font-display text-base font-bold tracking-tight sm:text-lg">
              Habits &amp; Budget
            </span>
          </button>

          {/* Zone 2: Desktop Nav (Home -> Budget -> Habits) */}
          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-[var(--line-soft)] p-1">
            {(
              [
                ['home', 'Home'],
                ['budget', 'Budget'],
                ['habits', 'Habits'],
                ['goals', 'Goals'],
                ['brainsync', 'BrainSync'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeSection === id
                    ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton variant="subtle" />
            </div>
            {!readOnly && (
              <button
                type="button"
                onClick={handleManualSave}
                disabled={manualSaving}
                aria-label="Save now"
                title="Save now"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:border hover:border-[var(--line)] hover:text-[var(--text)] disabled:opacity-60"
              >
                {manualSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleManualReload}
              aria-label="Reload"
              title="Reload"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:border hover:border-[var(--line)] hover:text-[var(--text)]"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsState({ open: true, section: 'general' })}
              aria-label="Settings"
              className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--text)] whitespace-nowrap shrink-0"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
              {(updater.swUpdateAvailable || updater.releaseHasUpdate) && (
                <span className="ml-0.5 h-2 w-2 rounded-full bg-[var(--budget)]" aria-label="Update available" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
        <UpdateBanner
          swUpdateAvailable={updater.swUpdateAvailable}
          releaseHasUpdate={updater.releaseHasUpdate}
          latestRelease={updater.latestRelease}
          onApplyWebUpdate={updater.applyWebUpdate}
        />

        {readOnly && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
            Read-only copy shown while offline or unable to sync with Supabase.
          </div>
        )}

        {activeSection === 'home' && (
          <HomeView
            name={store.name}
            habits={store.habits}
            budget={store.budget}
            onToggleHabit={handleToggleHabit}
            onToggleSubHabit={handleToggleSubHabit}
            onNavigate={navigate}
            onEditTxn={(t) => setTxnModal({ open: true, txn: t })}
          />
        )}

        {activeSection === 'budget' && (
          <BudgetView
            route={store.route}
            budget={store.budget}
            onNavigate={navigate}
            onOpenTxn={(t, preset) =>
              setTxnModal({ open: true, txn: t || null, presetType: preset || 'out' })
            }
            onUpdateBudget={handleUpdateBudget}
            onOpenSettingsCategories={() =>
              setSettingsState({ open: true, section: 'categories' })
            }
            searchInputRef={searchInputRef}
          />
        )}

        {activeSection === 'habits' && (
          <HabitsView
            route={store.route}
            habits={store.habits}
            onNavigate={navigate}
            onChangeMonth={handleChangeMonth}
            onToggleCheck={handleToggleHabit}
            onToggleSubCheck={handleToggleSubHabit}
            onOpenManage={() => setManageOpen(true)}
          />
        )}

        {activeSection === 'goals' && (
          <GoalsView
            lifeGoals={store.lifeGoals}
            onSaveGoal={handleSaveGoal}
            onDeleteGoal={handleDeleteGoal}
            onAddProgress={handleAddGoalProgress}
          />
        )}

        {activeSection === 'brainsync' && (
          <BrainSyncView
            items={store.brainSync}
            onAddTopic={handleAddTopic}
            onMarkDone={handleMarkRevisionDone}
            onReschedule={handleRescheduleRevision}
          />
        )}
      </main>

      {/* Desktop Floating Add Button */}
      <button
        type="button"
        onClick={() => setTxnModal({ open: true, txn: null, presetType: 'out' })}
        aria-label="Add transaction"
        className="fixed bottom-6 right-6 z-30 hidden h-14 w-14 items-center justify-center rounded-2xl bg-[var(--text)] text-[var(--bg)] shadow-lg transition-transform hover:scale-105 active:scale-95 sm:flex"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Mobile Bottom Navigation Bar — Order: Home -> Budget -> Habits -> Goals -> BrainSync -> Add */}
      <nav
        aria-label="Main navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--line)] bg-[var(--panel)]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-6 items-center px-0.5">
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              activeSection === 'home' ? 'text-[var(--text)]' : 'text-[var(--muted)]'
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(store.route.startsWith('budget') ? store.route : 'budget')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              activeSection === 'budget' ? 'text-[var(--budget)]' : 'text-[var(--muted)]'
            }`}
          >
            <Wallet className="h-5 w-5" />
            <span>Budget</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(store.route.startsWith('habit') ? store.route : 'habits')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              activeSection === 'habits' ? 'text-[var(--habits)]' : 'text-[var(--muted)]'
            }`}
          >
            <CheckSquare className="h-5 w-5" />
            <span>Habits</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('goals')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              activeSection === 'goals' ? 'text-[var(--goals)]' : 'text-[var(--muted)]'
            }`}
          >
            <Target className="h-5 w-5" />
            <span>Goals</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('brainsync')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              activeSection === 'brainsync' ? 'text-[var(--brain)]' : 'text-[var(--muted)]'
            }`}
          >
            <Brain className="h-5 w-5" />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={() => setTxnModal({ open: true, txn: null, presetType: 'out' })}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[var(--text)]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--text)] text-[var(--bg)]">
              <Plus className="h-4 w-4" />
            </span>
            <span>Add</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      {txnModal.open && (
        <TxnModal
          txn={txnModal.txn}
          presetType={txnModal.presetType}
          budget={store.budget}
          onSave={handleSaveTxn}
          onDelete={handleDeleteTxn}
          onDeleteCategory={handleDeleteCategory}
          onClose={() => setTxnModal({ open: false, txn: null })}
        />
      )}

      {manageOpen && (
        <ManageHabitsModal
          year={store.habits.year}
          month={store.habits.month}
          items={store.habits.habits[currentMonthKey] || []}
          onSave={handleSaveHabitsList}
          onClose={() => setManageOpen(false)}
        />
      )}

      {settingsState.open && (
        <SettingsModal
          store={store}
          initialSection={settingsState.section}
          userEmail={user.email}
          theme={theme}
          currentVersion={updater.currentVersion}
          swUpdateAvailable={updater.swUpdateAvailable}
          latestRelease={updater.latestRelease}
          releaseHasUpdate={updater.releaseHasUpdate}
          releaseBehindApp={updater.releaseBehindApp}
          checkingUpdates={updater.checking}
          lastChecked={updater.lastChecked}
          checkError={updater.checkError}
          onCheckUpdates={() => void updater.checkForUpdates(true)}
          onApplyWebUpdate={() => void updater.applyWebUpdate()}
          onChangeTheme={setTheme}
          onChangeName={(name) => {
            setStore((prev) => {
              const next = { ...prev, name };
              queueCloudSave(next);
              return next;
            });
          }}
          onAddCategory={handleAddCategory}
          onDeleteCategory={handleDeleteCategory}
          onRestore={handleRestore}
          onSignOut={handleSignOut}
          onClose={() => setSettingsState({ open: false, section: 'general' })}
          onToast={showToast}
        />
      )}

      <OfflineIndicator />
      <GraffitiOverlay />

      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl bg-[var(--text)] px-4 py-2 text-xs font-semibold text-[var(--bg)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
