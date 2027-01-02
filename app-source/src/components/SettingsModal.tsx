import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  LogOut,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import type { ReleaseInfo } from '../hooks/useAppUpdate';
import { allCats, validBudget, validHabits } from '../lib/helpers';
import type { AppStore, BudgetData, HabitsData, ThemeMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  store: AppStore;
  initialSection?: 'general' | 'categories' | 'mobile' | 'backup';
  userEmail?: string;
  theme: ThemeMode;
  currentVersion: string;
  swUpdateAvailable: boolean;
  latestRelease: ReleaseInfo | null;
  releaseHasUpdate: boolean;
  releaseBehindApp: boolean;
  checkingUpdates: boolean;
  lastChecked: string | null;
  checkError: string;
  onCheckUpdates: () => void;
  onApplyWebUpdate: () => void;
  onChangeTheme: (m: ThemeMode) => void;
  onChangeName: (name: string) => void;
  onAddCategory: (type: 'in' | 'out', name: string) => void;
  onDeleteCategory: (type: 'in' | 'out', name: string) => void;
  onRestore: (habits: HabitsData, budget?: BudgetData) => void;
  onSignOut: () => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const CAP_CMD = `npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap copy
npx cap open android`;

export const SettingsModal: React.FC<SettingsModalProps> = ({
  store,
  initialSection = 'general',
  userEmail,
  theme,
  currentVersion,
  swUpdateAvailable,
  latestRelease,
  releaseHasUpdate,
  releaseBehindApp,
  checkingUpdates,
  lastChecked,
  checkError,
  onCheckUpdates,
  onApplyWebUpdate,
  onChangeTheme,
  onChangeName,
  onAddCategory,
  onDeleteCategory,
  onRestore,
  onSignOut,
  onClose,
  onToast,
}) => {
  const [section, setSection] = useState<'general' | 'categories' | 'mobile' | 'backup'>(
    initialSection
  );
  const [catTab, setCatTab] = useState<'out' | 'in'>('out');
  const [newCatName, setNewCatName] = useState('');
  const [backupText, setBackupText] = useState(() => JSON.stringify(store, null, 2));
  const [copiedCap, setCopiedCap] = useState(false);

  const cats = allCats(store.budget);
  const activeCatList = catTab === 'in' ? cats.inc : cats.out;

  const handleAddCat = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    onAddCategory(catTab, trimmed);
    setNewCatName('');
  };

  const handleCopyBackup = async () => {
    try {
      await navigator.clipboard.writeText(backupText);
      onToast('Backup copied to clipboard');
    } catch {
      onToast('Select the text and copy manually');
    }
  };

  const handleCopyCap = async () => {
    try {
      await navigator.clipboard.writeText(CAP_CMD);
      setCopiedCap(true);
      onToast('Capacitor commands copied');
      setTimeout(() => setCopiedCap(false), 2000);
    } catch {
      onToast('Could not copy commands');
    }
  };

  const handleRestore = () => {
    try {
      const parsed = JSON.parse(backupText);
      if (parsed && parsed.app === 'hub' && validHabits(parsed.habits) && validBudget(parsed.budget)) {
        onRestore(parsed.habits, parsed.budget);
        onToast('Full backup restored');
        onClose();
        return;
      }
      if (validHabits(parsed)) {
        onRestore(parsed);
        onToast('Legacy habit backup restored');
        onClose();
        return;
      }
      onToast('Backup format not recognized');
    } catch {
      onToast('Invalid JSON backup text');
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBackupText(String(reader.result || ''));
      onToast('File loaded. Press Restore to apply.');
    };
    reader.readAsText(f);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl border border-[var(--line)] bg-[var(--panel)] shadow-2xl sm:rounded-2xl"
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-[var(--line)] sm:hidden" />

        <div className="flex items-center justify-between gap-2 border-b border-[var(--line-soft)] px-5 py-4">
          <h3 className="font-display text-lg font-bold text-[var(--text)]">Settings</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--line-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[var(--line-soft)] px-4 py-2.5">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--line-soft)] p-1">
            {(
              [
                ['general', 'General'],
                ['categories', 'Categories'],
                ['mobile', 'Updates'],
                ['backup', 'Backup'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  section === id
                    ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* GENERAL */}
          {section === 'general' && (
            <>
              <div>
                <label
                  htmlFor="s-name"
                  className="mb-1.5 block text-xs font-semibold text-[var(--muted)]"
                >
                  Your name
                </label>
                <input
                  id="s-name"
                  value={store.name}
                  onChange={(e) => onChangeName(e.target.value)}
                  placeholder="Shown in the Home greeting"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] focus:border-[var(--budget)] focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                  Theme
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--line-soft)] p-1">
                  {(
                    [
                      ['light', 'Light'],
                      ['dark', 'Dark'],
                      ['system', 'Match device'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onChangeTheme(val)}
                      aria-pressed={theme === val}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                        theme === val
                          ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--line-soft)] bg-[var(--panel-muted)] p-3.5 text-xs text-[var(--muted)]">
                <div className="font-semibold text-[var(--text)]">Signed in account</div>
                <div className="mt-0.5">{userEmail || 'Supabase user'}</div>
                <div className="mt-2">
                  Version <strong className="num text-[var(--text)]">{currentVersion}</strong> · Desktop shortcuts: <strong>N</strong> add, <strong>/</strong> search.
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger)]/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </>
          )}

          {/* CATEGORIES MANAGER */}
          {section === 'categories' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--line-soft)] p-1">
                <button
                  type="button"
                  onClick={() => setCatTab('out')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                    catTab === 'out'
                      ? 'bg-[var(--panel)] text-[var(--neg)] shadow-sm'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  Expense ({cats.out.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatTab('in')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                    catTab === 'in'
                      ? 'bg-[var(--panel)] text-[var(--pos)] shadow-sm'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  Income ({cats.inc.length})
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCat();
                    }
                  }}
                  placeholder={`Add ${catTab === 'in' ? 'income' : 'expense'} category...`}
                  className="min-h-[42px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3 text-sm text-[var(--text)] focus:border-[var(--budget)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCat}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-[var(--budget)] px-3.5 text-xs font-semibold text-[var(--budget-ink)]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>

              {activeCatList.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--muted)]">
                  No categories yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--line-soft)] rounded-xl border border-[var(--line-soft)] bg-[var(--panel-muted)]">
                  {activeCatList.map((cat) => {
                    const usageCount = store.budget.txns.filter(
                      (t) => t.type === catTab && t.cat === cat
                    ).length;
                    return (
                      <div
                        key={cat}
                        className="flex min-h-[46px] items-center justify-between gap-2 px-3.5 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--text)]">
                            {cat}
                          </div>
                          <div className="num text-[11px] text-[var(--muted)]">
                            {usageCount} {usageCount === 1 ? 'transaction' : 'transactions'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(catTab, cat)}
                          aria-label={`Delete ${cat}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--danger)]/10 hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              <p className="text-[11px] text-[var(--muted)]">
                Deleting a category removes it from dropdowns immediately without deleting past transaction history.
              </p>
            </div>
          )}

          {/* APP UPDATES & ANDROID */}
          {section === 'mobile' && (
            <div className="space-y-4">
              {/* In-App Update Checker */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-[var(--text)]">
                      App updates
                    </h4>
                    <p className="num text-xs text-[var(--muted)]">
                      Current version: {currentVersion}
                      {lastChecked ? ` · Checked ${lastChecked}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={checkingUpdates}
                    onClick={onCheckUpdates}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--budget)] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdates ? 'animate-spin' : ''}`} />
                    <span>{checkingUpdates ? 'Checking...' : 'Check now'}</span>
                  </button>
                </div>

                {checkError && <p className="text-xs text-[var(--danger)]">{checkError}</p>}

                {swUpdateAvailable && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--budget-soft)] p-3">
                    <span className="text-xs font-semibold text-[var(--text)]">
                      Web app update ready to install
                    </span>
                    <button
                      type="button"
                      onClick={onApplyWebUpdate}
                      className="min-h-[34px] rounded-lg bg-[var(--budget)] px-3 text-xs font-semibold text-[var(--budget-ink)]"
                    >
                      Update now
                    </button>
                  </div>
                )}

                {latestRelease && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line-soft)] bg-[var(--panel-muted)] p-3">
                    <div>
                      <div className="text-xs font-semibold text-[var(--text)]">
                        Latest published APK: <span className="num">{latestRelease.tag}</span>
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {releaseHasUpdate
                          ? 'A newer APK is ready to download.'
                          : releaseBehindApp
                            ? `This app (v${currentVersion}) is ahead of the last published APK — a new release hasn't been cut yet.`
                            : 'Your APK is up to date.'}
                      </div>
                    </div>
                    {latestRelease.apkUrl && (
                      <a
                        href={latestRelease.apkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--text)] px-3 text-xs font-semibold text-[var(--bg)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download APK</span>
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text)]">
                  <Smartphone className="h-4 w-4" />
                  <span>Install as home-screen app</span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--muted)]">
                  Installs full screen with automatic background updates and the same Supabase login.
                </p>
                <div className="mt-3">
                  <PWAInstallButton variant="full" />
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[var(--text)]">
                    Capacitor APK commands
                  </h4>
                  <button
                    type="button"
                    onClick={handleCopyCap}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-2.5 text-[11px] font-semibold text-[var(--text)]"
                  >
                    {copiedCap ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCap ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="mt-2.5 overflow-x-auto rounded-lg bg-[#0f1416] p-3 font-mono text-[11px] leading-relaxed text-[#e6edf0]">
                  {CAP_CMD}
                </pre>
              </div>
            </div>
          )}

          {/* BACKUP */}
          {section === 'backup' && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--muted)]">
                Your data syncs automatically to Supabase. Copy this JSON backup, load a file, or restore a previous full or Habit Tracker backup.
              </p>
              <textarea
                value={backupText}
                onChange={(e) => setBackupText(e.target.value)}
                rows={9}
                spellCheck={false}
                aria-label="Backup JSON"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] p-3 font-mono text-[11px] text-[var(--text)] focus:border-[var(--budget)] focus:outline-none"
              />
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFile}
                aria-label="Load backup JSON file"
                className="block w-full text-xs text-[var(--muted)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--line-soft)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--text)]"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyBackup}
                  className="min-h-[42px] rounded-xl border border-[var(--line)] px-3 text-xs font-semibold text-[var(--text)]"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={handleRestore}
                  className="min-h-[42px] flex-1 rounded-xl bg-[var(--text)] px-3 text-xs font-semibold text-[var(--bg)]"
                >
                  Restore from text
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-[var(--line-soft)] px-5 py-3 pb-safe text-right">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-5 text-xs font-semibold text-[var(--text)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
