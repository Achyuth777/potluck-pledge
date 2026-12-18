import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { errorMessage, getApi } from "../api";
import { ItemSections, Shell } from "../components";
import { formatEventDate } from "../format";
import type { Category, Item, PotluckEvent } from "../types";

const categories: { id: Category; label: string }[] = [
  { id: "dish", label: "Dish" },
  { id: "snack", label: "Snack" },
  { id: "supply", label: "Supply" },
  { id: "other", label: "Other" },
];

export function HostPage() {
  const { eventId = "", adminToken = "" } = useParams();
  const [event, setEvent] = useState<PotluckEvent | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [category, setCategory] = useState<Category>("dish");
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState("");
  const refreshGen = useRef(0);

  async function reload() {
    const gen = ++refreshGen.current;
    const view = await getApi().getEvent(eventId, adminToken);
    if (gen !== refreshGen.current) return;
    setEvent(view);
  }

  useEffect(() => {
    let cancelled = false;
    getApi()
      .getEvent(eventId, adminToken)
      .then((view) => {
        if (!cancelled) setEvent(view);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [eventId, adminToken]);

  async function onAdd(formEvent: FormEvent) {
    formEvent.preventDefault();
    setPending(true);
    setFormError(null);
    let saved = false;
    try {
      const item = await getApi().addItem(eventId, adminToken, { name: itemName, quantity, category });
      setItemName("");
      setQuantity(1);
      saved = true;
      refreshGen.current += 1;
      setEvent((current) => (current ? { ...current, items: [...current.items, item] } : current));
    } catch (err) {
      setFormError(errorMessage(err));
    }
    if (saved) {
      try {
        await reload();
      } catch {
        setFormError("The item was added, but the list could not refresh.");
      }
    }
    setPending(false);
  }

  async function onRemove(item: Item) {
    if (!window.confirm(`Remove ${item.name}? Claims on it will be removed too.`)) return;
    setFormError(null);
    let saved = false;
    try {
      await getApi().deleteItem(eventId, adminToken, item.id);
      saved = true;
      refreshGen.current += 1;
      setEvent((current) =>
        current ? { ...current, items: current.items.filter((candidate) => candidate.id !== item.id) } : current,
      );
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
    } catch {
      setCopied("");
    }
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

  const origin = window.location.origin;
  const guestUrl = `${origin}/e/${event.id}`;
  const hostUrl = `${origin}/host/${event.id}/${adminToken}`;
  const canEdit = event.isHost !== false;

  return (
    <Shell>
      <p className="eyebrow">Host board</p>
      <h1>{event.name}</h1>
      <p className="meta">
        {formatEventDate(event.date)} · Hosted by {event.hostName}
      </p>
      {event.isHost === false ? (
        <p className="banner" role="alert">
          This host link is not valid. You can read the list, but you cannot change it.
        </p>
      ) : (
        <p className="note">
          Share the guest link in the group chat. Keep this host link. It is the only lock on
          the list until login is added.
        </p>
      )}
      <div className="share">
        <label>
          Guest link
          <input readOnly value={guestUrl} onFocus={(input) => input.currentTarget.select()} />
        </label>
        <div className="row">
          <button type="button" className="secondary light" onClick={() => copy(guestUrl, "guest")}>
            {copied === "guest" ? "Copied" : "Copy guest link"}
          </button>
          <Link className="text-link" to={`/e/${event.id}`}>
            Open guest page
          </Link>
        </div>
        <label>
          Host link
          <input readOnly value={hostUrl} onFocus={(input) => input.currentTarget.select()} />
        </label>
        <button type="button" className="secondary light" onClick={() => copy(hostUrl, "host")}>
          {copied === "host" ? "Copied" : "Copy host link"}
        </button>
      </div>

      {canEdit ? (
        <form className="panel" onSubmit={onAdd}>
          <h2>Add something you need</h2>
          {formError ? (
            <p className="banner" role="alert">
              {formError}
            </p>
          ) : null}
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
          <button className="primary" type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add item"}
          </button>
        </form>
      ) : null}

      <ItemSections
        items={event.items}
        renderAction={(item) =>
          canEdit ? (
            <button type="button" className="danger" onClick={() => onRemove(item)}>
              Remove
            </button>
          ) : null
        }
      />
    </Shell>
  );
}
