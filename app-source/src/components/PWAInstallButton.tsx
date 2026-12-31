import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'solid' | 'subtle' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'solid' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  if (!isInstallable && !isIOS && variant === 'subtle') {
    return null;
  }

  const btnClasses =
    variant === 'full'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--text)] px-4 py-2.5 text-sm font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0'
      : variant === 'subtle'
        ? 'min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--text)] whitespace-nowrap shrink-0'
        : 'min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--text)] px-3.5 py-2 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={btnClasses}>
        <Download className="h-4 w-4 shrink-0" />
        <span>{isInstallable ? 'Install App' : isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-[var(--text)]">
                {isIOS ? 'Install on iPhone / iPad' : 'Install on your phone'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[var(--text)]">1.</span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1 text-[var(--text)]"><Share className="h-3.5 w-3.5" /> Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[var(--text)]">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-[var(--text)]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[var(--text)]">3.</span>
                  <span>
                    Tap <strong className="text-[var(--text)]">Add</strong> to launch full screen like a native app.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[var(--text)]">1.</span>
                  <span>
                    Open this app URL in <strong className="text-[var(--text)]">Chrome</strong> on Android (or Edge/Chrome on desktop).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[var(--text)]">2.</span>
                  <span>
                    Tap the browser menu (<strong className="text-[var(--text)]">⋮</strong>) and choose <strong className="text-[var(--text)]">Install app</strong> or <strong className="text-[var(--text)]">Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[var(--text)]">3.</span>
                  <span>
                    It opens full screen with your exact Supabase account and offline support.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] py-2.5 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
