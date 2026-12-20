import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { spring } from "../springs";
import { DishTile, type DishName } from "./DishTile";

type OrbitDish = { art: DishName; name: string; status: string };

// Decoration only. These are sample dishes, not data from a real potluck.
const dishes: OrbitDish[] = [
  { art: "biryani", name: "Biryani", status: "Claimed ✓" },
  { art: "momos", name: "Momos", status: "1 left" },
  { art: "samosas", name: "Samosas", status: "2 left" },
  { art: "pasta", name: "Pasta", status: "Claimed ✓" },
  { art: "brownies", name: "Brownies", status: "1 left" },
  { art: "gulab-jamun", name: "Gulab jamun", status: "Claimed ✓" },
  { art: "salad", name: "Salad", status: "1 left" },
  { art: "pizza", name: "Pizza", status: "3 left" },
  { art: "cake", name: "Cake", status: "Claimed ✓" },
];

const easeMs = 600;

/** Headline, the orbiting dishes, and the create form (children) above a glowing horizon. */
export function OrbitHero({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const copyScale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [1, 0.86]);
  const orbitY = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [0, -60]);
  const ring = useRef<HTMLDivElement>(null);
  const speed = useRef(1);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Slow the orbit to a stop, or back up to speed, instead of freezing it.
  function easeTo(target: number) {
    cancelAnimationFrame(frame.current);
    const animations = ring.current?.getAnimations?.({ subtree: true }) ?? [];
    const from = speed.current;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / easeMs));
      speed.current = from + (target - from) * progress;
      for (const animation of animations) animation.playbackRate = speed.current;
      if (progress < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }

  function onHover(event: PointerEvent, target: number) {
    if (event.pointerType === "mouse") easeTo(target);
  }

  return (
    <section className="hero" ref={hero}>
      <motion.div className="hero-copy" style={{ scale: copyScale }}>
        <h1>
          One list. <motion.span
            className="highlight"
            initial={{ rotate: -8, scale: 0.8 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={spring}
          >
            No doubles.
          </motion.span>
        </h1>
        <p className="lede">
          Five cakes and no plates? Share one link. Guests claim what you need, and a full item stays full.
        </p>
      </motion.div>
      <motion.div
        className="orbit"
        style={{ y: orbitY }}
        aria-hidden="true"
        onPointerEnter={(event) => onHover(event, 0)}
        onPointerLeave={(event) => onHover(event, 1)}
      >
        <div className="orbit-space">
          <div className="ring" ref={ring}>
            {dishes.map((dish, index) => (
              <div
                key={dish.name}
                className="orbit-card"
                style={{ "--index": index } as CSSProperties}
              >
                <DishTile dish={dish.art} className="orbit-face" eager>
                  <span className="dish-caption">
                    {dish.name}
                    <span className="orbit-status">{dish.status}</span>
                  </span>
                </DishTile>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
      <motion.div className="hero-form" initial={{ y: 48 }} animate={{ y: 0 }} transition={spring}>
        <div className="horizon" aria-hidden="true" />
        {children}
      </motion.div>
    </section>
  );
}
