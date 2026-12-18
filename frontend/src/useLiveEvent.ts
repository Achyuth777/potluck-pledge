import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage, getApi } from "./api";
import type { PotluckEvent } from "./types";

const refreshMs = 5000;

// Refetch while the tab is visible, and again when the tab or window
// comes back. A refresh never clears the event already on screen, so a
// poll cannot wipe what the host is typing.
export function useLiveEvent(eventId: string, adminToken?: string): {
  event: PotluckEvent | null;
  loadError: string | null;
  reload: () => Promise<void>;
  patchEvent: (update: (current: PotluckEvent) => PotluckEvent) => void;
} {
  const [event, setEvent] = useState<PotluckEvent | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const seen = useRef(false);
  const request = useRef(0);

  const reload = useCallback(async () => {
    const id = ++request.current;
    const view = await getApi().getEvent(eventId, adminToken);
    if (id !== request.current) return;
    seen.current = true;
    setEvent(view);
    setLoadError(null);
  }, [eventId, adminToken]);

  const patchEvent = useCallback((update: (current: PotluckEvent) => PotluckEvent) => {
    request.current += 1;
    setEvent((current) => (current ? update(current) : current));
  }, []);

  useEffect(() => {
    seen.current = false;
    setEvent(null);
    setLoadError(null);
    let cancelled = false;

    async function refresh() {
      const id = ++request.current;
      try {
        const view = await getApi().getEvent(eventId, adminToken);
        if (cancelled || id !== request.current) return;
        seen.current = true;
        setEvent(view);
        setLoadError(null);
      } catch (err: unknown) {
        if (cancelled || id !== request.current || seen.current) return;
        setLoadError(errorMessage(err));
      }
    }

    void refresh();

    const onFocus = () => {
      void refresh();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, refreshMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [eventId, adminToken]);

  return { event, loadError, reload, patchEvent };
}
