import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { errorMessage, getApi } from "../api";
import { CoverageSummary, ErrorBanner, Shell } from "../components";
import { Button } from "../components/Button";
import { CalendarButton } from "../components/CalendarButton";
import { GuestStrip } from "../components/GuestStrip";
import { ItemBoard } from "../components/ItemBoard";
import { LiveBadge } from "../components/LiveBadge";
import { ApiError } from "../errors";
import { formatEventDate } from "../format";
import { dropToken, loadGuestName, loadTokens, saveGuestName, saveToken } from "../storage";
import type { Item, PotluckEvent } from "../types";
import { useLiveEvent } from "../useLiveEvent";

// TODO(stretch): a "Brought" tick on the day, dietary tags (veg, Jain, no nuts),
// and a Hindi language toggle. Add them only after claim and release are solid.

type Note = { kind: "good" | "full"; text: string };

export function GuestPage() {
  const { eventId = "" } = useParams();
  const { event, loadError, reload, patchEvent } = useLiveEvent(eventId);
  const [name, setName] = useState(loadGuestName);
  const [tokens, setTokens] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [pendingIds, setPendingIds] = useState<Record<string, number>>({});
  // Items with a request under way. A second tap can land before the button turns off.
  const busyIds = useRef(new Set<string>());

  useEffect(() => {
    setNotes({});
    setTokens(loadTokens(eventId));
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

  // One message, on the card the guest just used.
  function showNote(itemId: string, note?: Note) {
    setNotes(note ? { [itemId]: note } : {});
  }

  async function onClaim(item: Item) {
    const guestName = name.trim();
    if (!guestName) {
      setError("Enter your name first.");
      return;
    }
    if (busyIds.current.has(item.id)) return;
    busyIds.current.add(item.id);
    markPending(item.id, 1);
    setError(null);
    showNote(item.id);
    let saved = false;
    try {
      const result = await getApi().claimItem(eventId, item.id, guestName);
      saveToken(eventId, result.claim.id, result.claim.releaseToken);
      setTokens(loadTokens(eventId));
      saveGuestName(guestName);
      saved = true;
      patchEvent((current) => addClaim(current, item.id, result.claim));
      showNote(item.id, { kind: "good", text: "It’s yours. The host can see it now." });
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError && err.code === "ITEM_FULL") {
        showNote(item.id, { kind: "full", text: "This one is full. Pick something still needed." });
      }
    }
    try {
      await reload();
    } catch {
      if (saved) setError("Your claim was saved, but the list could not refresh.");
    } finally {
      markPending(item.id, -1);
      busyIds.current.delete(item.id);
    }
  }

  async function onRelease(item: Item, claimId: string) {
    const releaseToken = tokens[claimId];
    if (!releaseToken || busyIds.current.has(item.id)) return;
    busyIds.current.add(item.id);
    markPending(item.id, 1);
    setError(null);
    showNote(item.id);
    let saved = false;
    try {
      await getApi().releaseClaim(eventId, item.id, claimId, releaseToken);
      dropToken(eventId, claimId);
      setTokens(loadTokens(eventId));
      saved = true;
      patchEvent((current) => removeClaim(current, item.id, claimId));
      showNote(item.id, { kind: "good", text: "Released. The spot is open again." });
    } catch (err) {
      setError(errorMessage(err));
    }
    try {
      if (saved) await reload();
    } catch {
      setError("Your claim was released, but the list could not refresh.");
    } finally {
      markPending(item.id, -1);
      busyIds.current.delete(item.id);
    }
  }

  if (loadError) {
    return (
      <Shell>
        <ErrorBanner message={loadError} />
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
      <header className="event-head">
        <h1>{event.name}</h1>
        <p className="meta">
          <span>{formatEventDate(event.date)}</span>
          <span>Hosted by {event.hostName}</span>
          <LiveBadge />
        </p>
        <CalendarButton event={event} guestName={name} />
      </header>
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
      {error ? <ErrorBanner message={error} floating /> : null}
      {event.items.length > 0 ? <CoverageSummary items={event.items} /> : null}
      <GuestStrip items={event.items} />
      {event.items.length === 0 ? (
        <p className="empty">The host has not added anything yet. Check back in a bit.</p>
      ) : (
        <ItemBoard
          items={event.items}
          keepId={Object.keys(notes)[0]}
          onFilter={() => setNotes({})}
          renderAction={(item) => (
            <ClaimActions
              item={item}
              name={name}
              tokens={tokens}
              pending={Boolean(pendingIds[item.id])}
              note={notes[item.id]}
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
    items: event.items.map((item) => {
      if (item.id !== itemId) return item;
      // A live refresh may already include this claim before the response arrives.
      if (item.claims.some((existing) => existing.id === claim.id)) return item;
      return {
        ...item,
        claimedCount: item.claimedCount + 1,
        claims: [...item.claims, claim],
      };
    }),
  };
}

function removeClaim(event: PotluckEvent, itemId: string, claimId: string): PotluckEvent {
  return {
    ...event,
    items: event.items.map((item) => {
      if (item.id !== itemId) return item;
      if (!item.claims.some((existing) => existing.id === claimId)) return item;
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
  note,
  onClaim,
  onRelease,
}: {
  item: Item;
  name: string;
  tokens: Record<string, string>;
  pending: boolean;
  note?: Note;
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
        <Button
          type="button"
          className="secondary"
          disabled={pending}
          aria-busy={pending}
          onClick={() => onRelease(mine.id)}
        >
          {pending ? "Saving…" : "Release my claim"}
        </Button>
      ) : null}
      {!mine || !full ? (
        <Button
          type="button"
          className={full ? "secondary" : "primary"}
          disabled={pending}
          aria-busy={pending}
          onClick={onClaim}
        >
          {pending ? "Saving…" : full ? "Try to claim" : "I'll bring this"}
        </Button>
      ) : null}
      <p className={note ? `card-note ${note.kind}` : "card-note"} role="status">
        {note?.text}
      </p>
    </div>
  );
}
