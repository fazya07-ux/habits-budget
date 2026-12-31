import React, { useState } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import type { ReleaseInfo } from '../hooks/useAppUpdate';

interface UpdateBannerProps {
  swUpdateAvailable: boolean;
  releaseHasUpdate: boolean;
  latestRelease: ReleaseInfo | null;
  onApplyWebUpdate: () => void;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({
  swUpdateAvailable,
  releaseHasUpdate,
  latestRelease,
  onApplyWebUpdate,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || (!swUpdateAvailable && !releaseHasUpdate)) {
    return null;
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--budget)]/35 bg-[var(--budget-soft)] px-4 py-3 text-sm">
      <div className="min-w-0 flex-1">
        <div className="font-display font-bold text-[var(--text)]">
          {swUpdateAvailable
            ? 'New web update ready'
            : `New APK update available (${latestRelease?.tag})`}
        </div>
        <div className="text-xs text-[var(--muted)]">
          {swUpdateAvailable
            ? 'Reload to apply the latest interface and features. Your data stays safe.'
            : 'Download the latest release APK or update directly inside Settings.'}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {swUpdateAvailable ? (
          <button
            type="button"
            onClick={onApplyWebUpdate}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--budget)] px-3.5 text-xs font-semibold text-[var(--budget-ink)] hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Update now</span>
          </button>
        ) : latestRelease?.apkUrl ? (
          <a
            href={latestRelease.apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--budget)] px-3.5 text-xs font-semibold text-[var(--budget-ink)] hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download APK</span>
          </a>
        ) : null}

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update notice"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--panel)]/60 hover:text-[var(--text)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
