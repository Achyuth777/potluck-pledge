import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { errorMessage, getApi } from "../api";
import { ItemSections, Shell } from "../components";
import { formatEventDate } from "../format";
import { dropToken, loadGuestName, loadTokens, saveGuestName, saveToken } from "../storage";
import type { Item, PotluckEvent } from "../types";

// TODO(stretch): a "Brought" tick on the day, dietary tags (veg, Jain, no nuts),
// and a Hindi language toggle. Add them only after claim and release are solid.

export function GuestPage() {
  const { eventId = "" } = useParams();
  const [event, setEvent] = useState<PotluckEvent | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState(loadGuestName);
  const [tokens, setTokens] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Record<string, number>>({});
  const refreshGen = useRef(0);

  async function reload() {
    const gen = ++refreshGen.current;
    const view = await getApi().getEvent(eventId);
    if (gen !== refreshGen.current) return;
    setEvent(view);
  }

  useEffect(() => {
    setTokens(loadTokens(eventId));
    let cancelled = false;
    getApi()
      .getEvent(eventId)
      .then((view) => {
        if (!cancelled) setEvent(view);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  function markPending(itemId: string, delta: number) {
    setPendingIds((current) => {
      const next = { ...current };
      const count = (next[itemId] ?? 0) + delta;
      if (count <= 0) delete next[itemId];
      else next[itemId] = count;
      return next;
    });
  }

  async function onClaim(item: Item) {
    const guestName = name.trim();
    if (!guestName) {
      setError("Enter your name first.");
      return;
    }
    markPending(item.id, 1);
    setError(null);
    let saved = false;
    try {
      const result = await getApi().claimItem(eventId, item.id, guestName);
      saveToken(eventId, result.claim.id, result.claim.releaseToken);
      setTokens(loadTokens(eventId));
      saveGuestName(guestName);
      saved = true;
      refreshGen.current += 1;
      setEvent((current) => (current ? addClaim(current, item.id, result.claim) : current));
    } catch (err) {
      setError(errorMessage(err));
    }
    try {
      await reload();
    } catch {
      if (saved) setError("Your claim was saved, but the list could not refresh.");
    } finally {
      markPending(item.id, -1);
    }
  }

  async function onRelease(item: Item, claimId: string) {
    const releaseToken = tokens[claimId];
    if (!releaseToken) return;
    markPending(item.id, 1);
    setError(null);
    let saved = false;
    try {
      await getApi().releaseClaim(eventId, item.id, claimId, releaseToken);
      dropToken(eventId, claimId);
      setTokens(loadTokens(eventId));
      saved = true;
      refreshGen.current += 1;
      setEvent((current) => (current ? removeClaim(current, item.id, claimId) : current));
    } catch (err) {
      setError(errorMessage(err));
    }
    if (saved) {
      try {
        await reload();
      } catch {
        setError("Your claim was released, but the list could not refresh.");
      }
    }
    markPending(item.id, -1);
  }

  if (loadError) {
    return (
      <Shell>
        <p className="banner" role="alert">
          {loadError}
        </p>
      </Shell>
    );
  }
  if (!event) {
    return (
      <Shell>
        <p className="loading">Loading the potluck…</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <p className="eyebrow">Guest link</p>
      <h1>{event.name}</h1>
      <p className="meta">
        {formatEventDate(event.date)} · Hosted by {event.hostName}
      </p>
      <form
        className="panel name-panel"
        onSubmit={(formEvent) => {
          formEvent.preventDefault();
        }}
      >
        <label>
          Your name
          <input
            value={name}
            onChange={(input) => {
              setName(input.target.value);
              saveGuestName(input.target.value);
            }}
            maxLength={40}
            placeholder="Priya"
            autoComplete="name"
          />
        </label>
        <p className="hint">Change the name if someone else is using this phone. Saved claims stay.</p>
      </form>
      {error ? (
        <p className="banner" role="alert">
          {error}
        </p>
      ) : null}
      {event.items.length === 0 ? (
        <p className="empty">The host has not added anything yet. Check back in a bit.</p>
      ) : (
        <ItemSections
          items={event.items}
          renderAction={(item) => (
            <ClaimActions
              item={item}
              name={name}
              tokens={tokens}
              pending={Boolean(pendingIds[item.id])}
              onClaim={() => onClaim(item)}
              onRelease={(claimId) => onRelease(item, claimId)}
            />
          )}
        />
      )}
    </Shell>
  );
}

function addClaim(
  event: PotluckEvent,
  itemId: string,
  claim: { id: string; guestName: string; createdAt: string },
): PotluckEvent {
  return {
    ...event,
    items: event.items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            claimedCount: item.claimedCount + 1,
            claims: [...item.claims, claim],
          }
        : item,
    ),
  };
}

function removeClaim(event: PotluckEvent, itemId: string, claimId: string): PotluckEvent {
  return {
    ...event,
    items: event.items.map((item) => {
      if (item.id !== itemId) return item;
      return {
        ...item,
        claimedCount: Math.max(0, item.claimedCount - 1),
        claims: item.claims.filter((claim) => claim.id !== claimId),
      };
    }),
  };
}

function ClaimActions({
  item,
  name,
  tokens,
  pending,
  onClaim,
  onRelease,
}: {
  item: Item;
  name: string;
  tokens: Record<string, string>;
  pending: boolean;
  onClaim: () => void;
  onRelease: (claimId: string) => void;
}) {
  const full = item.claimedCount >= item.quantity;
  const mine = item.claims.find((claim) => {
    return Boolean(tokens[claim.id]) && claim.guestName.toLowerCase() === name.trim().toLowerCase();
  });

  return (
    <div className="actions">
      {mine ? (
        <button type="button" className="secondary" disabled={pending} onClick={() => onRelease(mine.id)}>
          {pending ? "Saving…" : "Release my claim"}
        </button>
      ) : null}
      {!mine || !full ? (
        <button
          type="button"
          className={full ? "secondary" : "primary"}
          disabled={pending}
          onClick={onClaim}
        >
          {pending ? "Saving…" : full ? "Try to claim" : "I'll bring this"}
        </button>
      ) : null}
      {full && !mine ? <p className="full-note">All {item.quantity} claimed. Another claim is refused.</p> : null}
    </div>
  );
}
