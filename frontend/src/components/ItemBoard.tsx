import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Fill } from "../components";
import { itemKind, kinds, type Kind } from "../menu";
import { press, spring } from "../springs";
import type { Item } from "../types";
import { DishThumb } from "./DishThumb";

type Filter = "All" | "Still needed" | "Covered" | Kind;

const isFull = (item: Item) => item.claimedCount >= item.quantity;

function matches(item: Item, filter: Filter): boolean {
  if (filter === "All") return true;
  if (filter === "Still needed") return !isFull(item);
  if (filter === "Covered") return isFull(item);
  return itemKind(item) === filter;
}

/** Filter pills, then the list split into Still needed and Covered. */
export function ItemBoard({
  items,
  renderAction,
  keepId,
  onFilter,
}: {
  items: Item[];
  renderAction: (item: Item) => ReactNode;
  /** Stays on screen whatever the filter, so a guest sees the answer to their tap. */
  keepId?: string;
  onFilter?: () => void;
}) {
  const [picked, setPicked] = useState<Filter>("All");
  const filters: Filter[] = [
    "All",
    "Still needed",
    "Covered",
    ...kinds.filter((kind) => items.some((item) => itemKind(item) === kind)),
  ];
  // The last item of a kind can be removed while its pill is picked.
  const filter = filters.includes(picked) ? picked : "All";
  const shown = items.filter((item) => matches(item, filter) || item.id === keepId);
  const open = shown.filter((item) => !isFull(item));
  const full = shown.filter(isFull);
  const showOpen = filter === "All" || filter === "Still needed" || open.length > 0;
  const showFull = filter === "All" || filter === "Covered" || full.length > 0;

  const cards = (list: Item[]) => (
    <div className="cards">
      {list.map((item) => (
        <ItemCard key={item.id} item={item}>
          {renderAction(item)}
        </ItemCard>
      ))}
    </div>
  );

  return (
    <>
      <div className="filters" role="group" aria-label="Filter the list">
        {filters.map((name) => (
          <motion.button
            {...press}
            key={name}
            type="button"
            className="filter"
            aria-pressed={name === filter}
            onClick={() => {
              setPicked(name);
              onFilter?.();
            }}
          >
            {name} <span>{items.filter((item) => matches(item, name)).length}</span>
          </motion.button>
        ))}
      </div>
      <div className={showOpen && showFull ? "sections" : "sections single"}>
        {showOpen ? (
          <section className="section" aria-labelledby="needed-heading">
            <h2 id="needed-heading">
              Still needed <span className="count-pill">{open.length}</span>
            </h2>
            {open.length === 0 ? <p className="empty">Everything on the list is covered.</p> : cards(open)}
          </section>
        ) : null}
        {showFull ? (
          <section className="section" aria-labelledby="covered-heading">
            <h2 id="covered-heading">
              Covered <span className="count-pill">{full.length}</span>
            </h2>
            {full.length === 0 ? <p className="empty">Nothing is fully covered yet.</p> : cards(full)}
          </section>
        ) : null}
      </div>
    </>
  );
}

function ItemCard({ item, children }: { item: Item; children?: ReactNode }) {
  const full = isFull(item);
  const width = item.quantity === 0 ? 0 : Math.min(100, Math.round((item.claimedCount / item.quantity) * 100));
  const left = item.quantity - item.claimedCount;
  const kind = itemKind(item);
  return (
    <motion.article
      className={full ? "card full" : "card open"}
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={spring}
    >
      <div className="card-head">
        <DishThumb item={item} />
        <div className="card-title">
          <h3>{item.name}</h3>
          <span className={`tag ${kind.toLowerCase()}`}>{kind}</span>
        </div>
      </div>
      <p className="count">
        {item.claimedCount} of {item.quantity} claimed
        <span className={full ? "badge full" : "badge"}>
          {full ? "Full" : left === 1 ? "1 spot left" : `${left} spots left`}
        </span>
      </p>
      <div className="bar" aria-hidden="true">
        <Fill percent={width} />
      </div>
      {item.claims.length > 0 ? (
        <ul className="names">
          {item.claims.map((claim) => (
            <li key={claim.id}>{claim.guestName}</li>
          ))}
        </ul>
      ) : (
        <p className="nobody">Nobody yet</p>
      )}
      {children}
    </motion.article>
  );
}
