import { motion } from "motion/react";
import { guestDishes } from "../guests";
import { spring } from "../springs";
import type { Item } from "../types";

/** One chip per guest, with everything they are bringing. Hidden until someone claims. */
export function GuestStrip({ items }: { items: Item[] }) {
  const guests = guestDishes(items);
  if (guests.length === 0) return null;
  return (
    <section className="guest-strip" aria-labelledby="guests-heading">
      <h2 id="guests-heading">Guests bringing dishes</h2>
      <ul>
        {guests.map(({ name, dishes }) => (
          <motion.li
            key={name.toLowerCase()}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={spring}
          >
            <span className="avatar" aria-hidden="true">
              {[...name][0]?.toUpperCase()}
            </span>
            <span>{`${name}: ${dishes}`}</span>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
