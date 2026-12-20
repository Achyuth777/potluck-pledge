import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { apiModeLabel } from "./api";
import { goToCreateForm } from "./createForm";
import { coverage } from "./guests";
import { press, spring } from "./springs";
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
  const { spots, covered } = coverage(items);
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
export function Fill({ percent }: { percent: number }) {
  return <motion.span initial={{ x: "-100%" }} animate={{ x: `${percent - 100}%` }} transition={spring} />;
}

/** The home page passes its own footer, which also switches on the home page layout. */
export function Shell({ children, homeFooter }: { children: ReactNode; homeFooter?: ReactNode }) {
  const home = homeFooter !== undefined;
  return (
    <div className={home ? "page home" : "page"}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="topbar" aria-label="Potluck Pledge">
        <Link to="/" className="brand">
          <PotIcon />
          <span>Potluck Pledge</span>
        </Link>
        {home ? (
          <motion.a
            {...press}
            className="nav-cta"
            href="#create"
            onClick={(click) => {
              click.preventDefault();
              goToCreateForm();
            }}
          >
            Create a potluck
          </motion.a>
        ) : null}
      </header>
      <main id="content">{children}</main>
      {home ? homeFooter : <footer className="foot">{apiModeLabel()}</footer>}
    </div>
  );
}

function PotIcon() {
  return (
    <svg className="pot" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M8 14h16c0 6.2-3.4 10-8 10s-8-3.8-8-10z" fill="currentColor" />
      <path d="M6.5 13h19v2.2h-19z" fill="#fff07a" />
      <path
        d="M12 13c.4-3 2-5 4-5s3.6 2 4 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}
