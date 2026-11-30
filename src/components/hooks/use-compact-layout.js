import { useSyncExternalStore } from "react";

const desktopQuery = "(min-width: 64rem)";

function subscribe(callback) {
  const media = window.matchMedia?.(desktopQuery);
  media?.addEventListener("change", callback);
  return () => media?.removeEventListener("change", callback);
}

function isCompact() {
  return window.matchMedia ? !window.matchMedia(desktopQuery).matches : false;
}

export function useCompactLayout() {
  return useSyncExternalStore(subscribe, isCompact, () => false);
}
