import { useSyncExternalStore } from "react";

function subscribe(notify: () => void) {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}

/** The boards refetch every 5 seconds (useLiveEvent). Says so, unless the phone has no network. */
export function LiveBadge() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  return <span className={online ? "live" : "live off"}>{online ? "Live · 5s sync" : "Offline · will retry"}</span>;
}
