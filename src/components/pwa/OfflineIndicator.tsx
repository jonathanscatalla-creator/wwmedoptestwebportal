'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

function subscribeOnline(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}

export function OfflineIndicator() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    () => true
  );
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const handleUpdateAvailable = (event: Event) => {
      const custom = event as CustomEvent<ServiceWorker>;
      if (custom.detail) {
        setWaitingWorker(custom.detail);
      }
    };
    window.addEventListener('wwme-sw-update-available', handleUpdateAvailable);
    return () => {
      window.removeEventListener('wwme-sw-update-available', handleUpdateAvailable);
    };
  }, []);

  const handleApplyUpdate = () => {
    if (!waitingWorker) return;
    navigator.serviceWorker?.addEventListener(
      'controllerchange',
      () => {
        window.location.reload();
      },
      { once: true }
    );
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    setWaitingWorker(null);
  };

  if (isOnline && !waitingWorker) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2">
      {!isOnline && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-md"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>Offline — reconnect to sync updates.</span>
        </div>
      )}

      {waitingWorker && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[#00A3AD]/30 bg-white px-3.5 py-2 text-xs text-[#1A1C1E] shadow-lg"
        >
          <span className="font-medium">A new WWME DOP update is ready.</span>
          <button
            type="button"
            onClick={handleApplyUpdate}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
          >
            <RefreshCw className="h-3 w-3" />
            Reload
          </button>
        </div>
      )}
    </div>
  );
}
