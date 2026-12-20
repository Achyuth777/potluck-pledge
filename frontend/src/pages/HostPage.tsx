import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Link, useParams } from "react-router-dom";
import { errorMessage, getApi } from "../api";
import { CoverageSummary, ErrorBanner, Shell } from "../components";
import { Button } from "../components/Button";
import { CalendarButton } from "../components/CalendarButton";
import { GuestStrip } from "../components/GuestStrip";
import { ItemBoard } from "../components/ItemBoard";
import { LiveBadge } from "../components/LiveBadge";
import { QrDialog } from "../components/QrDialog";
import { QuickFill, type FillProgress } from "../components/QuickFill";
import { formatEventDate } from "../format";
import { groupStatus } from "../guests";
import type { Template } from "../menu";
import type { Category, Item } from "../types";
import { useLiveEvent } from "../useLiveEvent";
import { press } from "../springs";

const categories: { id: Category; label: string }[] = [
  { id: "dish", label: "Dish" },
  { id: "snack", label: "Snack" },
  { id: "supply", label: "Supply" },
  { id: "other", label: "Other" },
];

export function HostPage() {
  const { eventId = "", adminToken = "" } = useParams();
  const { event, loadError, reload, patchEvent } = useLiveEvent(eventId, adminToken);
  const [formError, setFormError] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [category, setCategory] = useState<Category>("dish");
  const [pending, setPending] = useState(false);
  const addBusy = useRef(false);
  const [copied, setCopied] = useState("");
  const [copyFailed, setCopyFailed] = useState(false);
  const [filling, setFilling] = useState<FillProgress | null>(null);
  const fillBusy = useRef(false);
  const [fillNote, setFillNote] = useState("");
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function showItem(item: Item) {
    patchEvent((current) =>
      current.items.some((existing) => existing.id === item.id)
        ? current
        : { ...current, items: [...current.items, item] },
    );
  }

  // One request at a time, so the items keep the menu's order.
  async function onQuickFill({ name, items }: Template) {
    // A second tap can land before the buttons turn off, and would add everything twice.
    if (fillBusy.current) return;
    fillBusy.current = true;
    setFormError(null);
    setFillNote("");
    let done = 0;
    setFilling({ name, done, total: items.length });
    try {
      for (const input of items) {
        showItem(await getApi().addItem(eventId, adminToken, input));
        done += 1;
        setFilling({ name, done, total: items.length });
      }
      setFillNote(`Added the ${name} menu: ${done} items.`);
    } catch (err) {
      setFormError(`Added ${done} of ${items.length} items, then stopped. ${errorMessage(err)}`);
    }
    setFilling(null);
    fillBusy.current = false;
  }

  async function onAdd(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (addBusy.current) return;
    addBusy.current = true;
    setPending(true);
    setFormError(null);
    let saved = false;
    try {
      const item = await getApi().addItem(eventId, adminToken, { name: itemName, quantity, category });
      setItemName("");
      setQuantity(1);
      saved = true;
      showItem(item);
    } catch (err) {
      setFormError(errorMessage(err));
    }
    try {
      if (saved) await reload();
    } catch {
      setFormError("The item was added, but the list could not refresh.");
    } finally {
      setPending(false);
      addBusy.current = false;
    }
  }

  async function onRemove(item: Item) {
    if (!window.confirm(`Remove ${item.name}? Claims on it will be removed too.`)) return;
    setFormError(null);
    let saved = false;
    try {
      await getApi().deleteItem(eventId, adminToken, item.id);
      saved = true;
      patchEvent((current) => ({
        ...current,
        items: current.items.filter((candidate) => candidate.id !== item.id),
      }));
    } catch (err) {
      setFormError(errorMessage(err));
    }
    if (saved) {
      try {
        await reload();
      } catch {
        setFormError("The item was removed, but the list could not refresh.");
      }
    }
  }

  async function copy(value: string, which: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setCopyFailed(false);
    } catch {
      setCopied("");
      setCopyFailed(true);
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

  const origin = window.location.origin;
  const guestUrl = `${origin}/e/${event.id}`;
  const hostUrl = `${origin}/host/${event.id}/${adminToken}`;
  const canEdit = event.isHost !== false;
  const shareText = `${event.name} — claim a spot: ${guestUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const canNativeShare = typeof navigator.share === "function";
  const shareTitle = event.name;

  async function onNativeShare() {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: shareTitle,
        text: `${shareTitle} — claim a spot`,
        url: guestUrl,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
  }

  return (
    <Shell>
      <header className="event-head">
        <h1>{event.name}</h1>
        <p className="meta">
          <span>Host board</span>
          <span>{formatEventDate(event.date)}</span>
          <span>Hosted by {event.hostName}</span>
          <LiveBadge />
        </p>
        <CalendarButton event={event} />
      </header>
      {event.isHost === false ? (
        <ErrorBanner message="This host link is not valid. You can read the list, but you cannot change it." />
      ) : null}
      <CoverageSummary items={event.items} />
      {canEdit && (event.items.length === 0 || filling) ? (
        <QuickFill progress={filling} onPick={(template) => void onQuickFill(template)} />
      ) : null}
      <p className="fill-note" role="status">
        {fillNote}
      </p>
      <GuestStrip items={event.items} />
      <div className="host-tools">
        {canEdit ? (
          <form className="panel" onSubmit={onAdd}>
            <h2>Add something you need</h2>
            {formError ? <ErrorBanner message={formError} /> : null}
            <label>
              Item
              <input
                value={itemName}
                onChange={(input) => setItemName(input.target.value)}
                maxLength={80}
                required
                placeholder="Paper plates"
              />
            </label>
            <div className="split">
              <label>
                How many
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={quantity}
                  onChange={(input) => setQuantity(Number(input.target.value))}
                  required
                />
              </label>
              <label>
                Kind
                <select value={category} onChange={(input) => setCategory(input.target.value as Category)}>
                  {categories.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Button className="primary" type="submit" disabled={pending} aria-busy={pending}>
              {pending ? "Adding…" : "Add item"}
            </Button>
          </form>
        ) : null}
        <section className="panel share" aria-labelledby="share-heading">
          <h2 id="share-heading">Invite your guests</h2>
          <label>
            Guest link
            <input readOnly value={guestUrl} onFocus={(input) => input.currentTarget.select()} />
          </label>
          <div className="row">
            <motion.a {...press} className="button-link whatsapp" href={whatsappHref} target="_blank" rel="noopener noreferrer">
              Share on WhatsApp
            </motion.a>
            <Button type="button" className="secondary" onClick={() => copy(guestUrl, "guest")}>
              {copied === "guest" ? "Copied" : "Copy guest link"}
            </Button>
            <Button
              type="button"
              className="secondary"
              onClick={() => copy(groupStatus(event, guestUrl), "status")}
            >
              {copied === "status" ? "Copied" : "Copy group status"}
            </Button>
            <Button type="button" className="secondary" aria-haspopup="dialog" onClick={() => setShowQr(true)}>
              QR code
            </Button>
            {canNativeShare ? (
              <Button type="button" className="secondary" onClick={() => void onNativeShare()}>
                Share
              </Button>
            ) : null}
            <Link className="text-link" to={`/e/${event.id}`}>
              Open guest page
            </Link>
          </div>
          {copyFailed ? <ErrorBanner message="This browser blocked copying. Use Share on WhatsApp instead." /> : null}
          <div className="host-link">
            <label>
              Host link
              <input readOnly value={hostUrl} onFocus={(input) => input.currentTarget.select()} />
            </label>
            <p className="hint">Keep this one private and save it. Anyone who has it can change your list.</p>
            <Button type="button" className="secondary" onClick={() => copy(hostUrl, "host")}>
              {copied === "host" ? "Copied" : "Copy host link"}
            </Button>
          </div>
        </section>
      </div>

      {event.items.length === 0 ? (
        <p className="empty">Nothing on the list yet. Add the first thing you need, then invite your guests.</p>
      ) : (
        <ItemBoard
          items={event.items}
          renderAction={(item) =>
            canEdit ? (
              <Button type="button" className="danger" onClick={() => onRemove(item)}>
                Remove
              </Button>
            ) : null
          }
        />
      )}
      {showQr ? <QrDialog eventName={event.name} url={guestUrl} onClose={() => setShowQr(false)} /> : null}
    </Shell>
  );
}
