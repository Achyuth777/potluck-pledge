import type { Variants } from "motion/react";

/** The one spring used across the site. styles.css has the same curve as --spring. */
export const spring = { type: "spring", stiffness: 260, damping: 24, mass: 0.9 } as const;

/** Parent: shows its children one after another the first time it scrolls into view. */
export const stagger: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.09 } } };

/** Child: fades up and settles. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.96 },
  shown: { opacity: 1, y: 0, scale: 1, transition: spring },
};

export const revealOnScroll = {
  variants: stagger,
  initial: "hidden",
  whileInView: "shown",
  viewport: { once: true, amount: 0.2 },
} as const;

export const press = { whileHover: { scale: 1.03 }, whileTap: { scale: 0.94 }, transition: spring } as const;
