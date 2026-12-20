import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { apiModeLabel } from "./api";
import { categoryLabel } from "./format";
import { spring } from "./springs";
import type { Item } from "./types";

/** With `floating`, the banner stays in view and the page does not jump to it. */
export function ErrorBanner({ message, floating = false }: { message: string; floating?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: floating });
  }, [message, floating]);
  return (
    <p ref={ref} className={floating ? "banner floating" : "banner"} role="alert" tabIndex={-1}>
      {message}
    </p>
  );
}

export function CoverageSummary({ items }: { items: Item[] }) {
  const spots = items.reduce((sum, item) => sum + item.quantity, 0);
  const covered = items.reduce((sum, item) => sum + Math.min(item.claimedCount, item.quantity), 0);
  const width = spots === 0 ? 0 : Math.min(100, Math.round((covered / spots) * 100));
  const label = `${covered} of ${spots} spots covered`;
  return (
    <section className="coverage" aria-labelledby="coverage-heading">
      <h2 id="coverage-heading" className="coverage-title">
        {label}
      </h2>
      <div
        className="bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={Math.max(spots, 0)}
        aria-valuenow={covered}
        aria-label={label}
      >
        <Fill percent={width} />
      </div>
    </section>
  );
}

/** The filled part slides in from the left, so its rounded end keeps its shape. */
function Fill({ percent }: { percent: number }) {
  return <motion.span initial={{ x: "-100%" }} animate={{ x: `${percent - 100}%` }} transition={spring} />;
}

export function focusCreateField() {
  const input = document.getElementById("event-name");
  if (!(input instanceof HTMLInputElement)) return;
  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  input.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  input.focus({ preventScroll: true });
}

export function Shell({ children, home = false }: { children: ReactNode; home?: boolean }) {
  function jumpToCreate() {
    focusCreateField();
  }

  return (
    <div className={home ? "page page-home" : "page page-app"}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="topbar" aria-label="Potluck Pledge">
        <div className="nav-pill">
          <Link to="/" className="brand">
            <PotIcon />
            <span>Potluck Pledge</span>
          </Link>
          {home ? (
            <button type="button" className="nav-cta" onClick={jumpToCreate}>
              Create a potluck
            </button>
          ) : (
            <Link to="/" className="nav-cta">
              Create a potluck
            </Link>
          )}
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="foot">{apiModeLabel()}</footer>
    </div>
  );
}

export function ItemSections({
  items,
  renderAction,
}: {
  items: Item[];
  renderAction: (item: Item) => ReactNode;
}) {
  const open = items.filter((item) => item.claimedCount < item.quantity);
  const full = items.filter((item) => item.claimedCount >= item.quantity);
  return (
    <div className="sections">
      <section className="section" aria-labelledby="needed-heading">
        <h2 id="needed-heading">
          Still needed <span className="count-pill">{open.length}</span>
        </h2>
        {open.length === 0 ? (
          <p className="empty">Everything on the list is covered.</p>
        ) : (
          <div className="cards">
            {open.map((item) => (
              <ItemCard key={item.id} item={item}>
                {renderAction(item)}
              </ItemCard>
            ))}
          </div>
        )}
      </section>
      <section className="section" aria-labelledby="covered-heading">
        <h2 id="covered-heading">
          Covered <span className="count-pill">{full.length}</span>
        </h2>
        {full.length === 0 ? (
          <p className="empty">Nothing is fully covered yet.</p>
        ) : (
          <div className="cards">
            {full.map((item) => (
              <ItemCard key={item.id} item={item}>
                {renderAction(item)}
              </ItemCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function ItemCard({ item, children }: { item: Item; children?: ReactNode }) {
  const full = item.claimedCount >= item.quantity;
  const width = item.quantity === 0 ? 0 : Math.min(100, Math.round((item.claimedCount / item.quantity) * 100));
  const left = item.quantity - item.claimedCount;
  return (
    <motion.article
      className={full ? "card full" : "card open"}
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={spring}
    >
      <div className="card-head">
        <h3>{item.name}</h3>
        <span className="tag">{categoryLabel(item.category)}</span>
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

function PotIcon() {
  return (
    <svg className="pot" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M8 14h16c0 6.2-3.4 10-8 10s-8-3.8-8-10z" fill="currentColor" />
      <path d="M6.5 13h19v2.2h-19z" fill="#ffd56a" />
      <path
        d="M12 13c.4-3 2-5 4-5s3.6 2 4 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}
