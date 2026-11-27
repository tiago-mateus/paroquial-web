/** Reload a stale public bundle at most once per minute. Storage failure disables automatic reload. */
export function recoverChunkLoad({ storage, reload, now, online, pathname }: {
  storage: Pick<Storage, "getItem" | "setItem">;
  reload: () => void;
  now: number;
  online: boolean;
  pathname: string;
}) {
  if (!online || /\/admin(?:\/|$)/.test(pathname)) return false;
  const key = "paroquial:chunk-recovery";
  try {
    const previous = Number(storage.getItem(key));
    if (previous > 0 && now - previous < 60_000) return false;
    storage.setItem(key, String(now));
  } catch { return false; }
  reload();
  return true;
}

export function installChunkRecovery() {
  window.addEventListener("vite:preloadError", () => {
    try {
      recoverChunkLoad({ storage: window.sessionStorage, reload: () => window.location.reload(), now: Date.now(), online: navigator.onLine, pathname: window.location.pathname });
    } catch { /* The error boundary remains available when browser storage is blocked. */ }
  });
}
