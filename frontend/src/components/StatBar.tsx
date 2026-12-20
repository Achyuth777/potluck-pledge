import { motion } from "motion/react";
import { revealOnScroll, rise } from "../springs";
import { DishTile, type DishName } from "./DishTile";

// Facts about how the app works, not usage numbers.
const stats: { value: string; label: string; dish: DishName }[] = [
  { value: "0", label: "Accounts required", dish: "biryani" },
  { value: "5s", label: "Live board refresh", dish: "samosas" },
  { value: "1", label: "Link to share on WhatsApp", dish: "gulab-jamun" },
  { value: "409", label: "Atomic last-spot guard", dish: "cake" },
];

export function StatBar() {
  return (
    <motion.ul className="stats" aria-label="How it works, in numbers" {...revealOnScroll}>
      {stats.map(({ value, label, dish }) => (
        <motion.li key={value} variants={rise}>
          <span className="stat-top">
            <b>{value}</b>
            <DishTile dish={dish} />
          </span>
          <span className="stat-label">{label}</span>
        </motion.li>
      ))}
    </motion.ul>
  );
}
