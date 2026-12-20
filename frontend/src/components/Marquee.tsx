import type { ReactNode } from "react";

// Each half must be wider than the widest screen, or a gap shows before the loop restarts.
const repeats = [0, 1, 2, 3];

/** Endless ribbon: two identical halves slide left by exactly one half, then start over unseen. */
export function Marquee({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className={`marquee ${className}`} aria-hidden="true">
      <div className="marquee-track">
        {[0, 1].map((half) => (
          <div className="marquee-half" key={half}>
            {repeats.map((copy) => (
              <ul key={copy}>{children}</ul>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
