import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { spring } from "../springs";
import { DishTile, type DishName } from "./DishTile";

type Occasion = { title: string; text: string; pill: string; color: string; dishes: [DishName, string][] };

const occasions: Occasion[] = [
  {
    title: "Office",
    text: "Team lunches and farewell spreads without 40 Slack replies.",
    pill: "Zero sign-in needed",
    color: "#ffec85",
    dishes: [
      ["samosas", "Samosas"],
      ["pizza", "Pizza"],
      ["brownies", "Brownies"],
    ],
  },
  {
    title: "Friends",
    text: "Diwali nights, terrace hangs, and flatmate dinners in one shared link.",
    pill: "Shared with 12 friends",
    color: "#ffc9a3",
    dishes: [
      ["momos", "Momos"],
      ["biryani", "Biryani"],
      ["gulab-jamun", "Gulab jamun"],
    ],
  },
  {
    title: "Family",
    text: "Sunday feasts where everyone sees what’s still needed.",
    pill: "Live 5s updates",
    color: "#d6f59b",
    dishes: [
      ["pasta", "Pasta"],
      ["salad", "Salad"],
      ["cake", "Cake"],
    ],
  },
];

// Where the three photo cards land when they fan out.
const fan = [
  { rotate: -11, y: 14 },
  { rotate: 2, y: -10 },
  { rotate: 12, y: 18 },
];

export function OccasionDeck() {
  const deck = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: deck, offset: ["start start", "end end"] });
  return (
    <section className="occasion-deck" aria-labelledby="deck-heading">
      <h2 id="deck-heading">Whoever’s coming over</h2>
      <div className="deck" ref={deck}>
        {occasions.map((occasion, index) => (
          <DeckCard key={occasion.title} occasion={occasion} index={index} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}

function DeckCard({ occasion, index, progress }: { occasion: Occasion; index: number; progress: MotionValue<number> }) {
  const still = useReducedMotion();
  const last = occasions.length - 1;
  // Each card shrinks a little as the next ones slide over it.
  const scale = useTransform(progress, [index / last, 1], still || index === last ? [1, 1] : [1, 1 - (last - index) * 0.05]);
  return (
    <motion.article
      className="deck-card"
      style={{ scale, "--card": occasion.color, "--i": index } as unknown as CSSProperties}
    >
      <div className="deck-copy">
        <h3>{occasion.title}</h3>
        <p>{occasion.text}</p>
      </div>
      <motion.div
        className="fan"
        aria-hidden="true"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, amount: 0.4 }}
        variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.08 } } }}
      >
        {occasion.dishes.map(([dish, name], slot) => (
          <motion.figure
            key={dish}
            variants={{
              hidden: { opacity: 0, rotate: 0, y: 70, scale: 0.8 },
              shown: { opacity: 1, scale: 1, ...fan[slot], transition: spring },
            }}
            whileHover={{ scale: 1.07, rotate: 0, transition: spring }}
          >
            <DishTile dish={dish}>
              <figcaption className="dish-caption">{name}</figcaption>
            </DishTile>
          </motion.figure>
        ))}
      </motion.div>
      <span className="deck-pill">{occasion.pill}</span>
    </motion.article>
  );
}
