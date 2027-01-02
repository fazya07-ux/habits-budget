import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { APP_VERSION, GITHUB_REPO, isNewerVersion } from '../lib/helpers';

export interface ReleaseInfo {
  tag: string;
  apkUrl: string | null;
  releaseUrl: string;
  notes?: string;
}

export function useAppUpdate() {
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);
  const [updateSWFn, setUpdateSWFn] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [latestRelease, setLatestRelease] = useState<ReleaseInfo | null>(null);
  const [releaseHasUpdate, setReleaseHasUpdate] = useState(false);
  const [releaseBehindApp, setReleaseBehindApp] = useState(false);
  const [checkError, setCheckError] = useState('');

  useEffect(() => {
    try {
      const update = registerSW({
        onNeedRefresh() {
          setSwUpdateAvailable(true);
        },
        onOfflineReady() {
          // silently ready offline
        },
      });
      setUpdateSWFn(() => update);
    } catch {
      // ignore in environments without SW support
    }
  }, []);

  const checkForUpdates = useCallback(async (manual = false) => {
    if (manual) {
      setChecking(true);
      setCheckError('');
    }
    try {
      // 1. Check Service Worker for newer web app bundle
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting) {
            setSwUpdateAvailable(true);
          }
        }
      }

      window.dispatchEvent(new Event('hub-check-update'));

      // 2. Check latest GitHub release for newer APK
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (res.ok) {
        const data = await res.json();
        const tag = String(data.tag_name || '');
        const assets: Array<{ name: string; browser_download_url: string }> = Array.isArray(data.assets)
          ? data.assets
          : [];
        const apkAsset = assets.find((a) => a.name.toLowerCase().endsWith('.apk'));
        const info: ReleaseInfo = {
          tag,
          apkUrl: apkAsset?.browser_download_url || null,
          releaseUrl: data.html_url || `https://github.com/${GITHUB_REPO}/releases`,
          notes: typeof data.body === 'string' ? data.body.slice(0, 240) : undefined,
        };
        setLatestRelease(info);
        setReleaseHasUpdate(isNewerVersion(tag, APP_VERSION));
        setReleaseBehindApp(isNewerVersion(APP_VERSION, tag));
      }
      setLastChecked(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch {
      if (manual) setCheckError('Could not reach update server. Check your internet.');
    } finally {
      if (manual) setChecking(false);
    }
  }, []);

  useEffect(() => {
    // Soft background check on startup after a brief delay
    const t = setTimeout(() => {
      void checkForUpdates(false);
    }, 3000);
    return () => clearTimeout(t);
  }, [checkForUpdates]);

  const applyWebUpdate = async () => {
    if (updateSWFn) {
      await updateSWFn(true);
    } else {
      window.location.reload();
    }
  };

  return {
    currentVersion: APP_VERSION,
    swUpdateAvailable,
    latestRelease,
    releaseHasUpdate,
    releaseBehindApp,
    checking,
    lastChecked,
    checkError,
    checkForUpdates,
    applyWebUpdate,
  };
}
