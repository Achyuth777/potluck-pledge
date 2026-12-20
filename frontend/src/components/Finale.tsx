import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { apiModeLabel } from "../api";
import { goToCreateForm } from "../createForm";
import { revealOnScroll, rise } from "../springs";
import { Button } from "./Button";
import { DishTile, type DishName } from "./DishTile";
import { Marquee } from "./Marquee";

const ribbon: DishName[] = ["biryani", "momos", "samosas", "pasta", "brownies", "gulab-jamun", "salad", "pizza", "cake"];

/** The end of the home page, and its footer. */
export function Finale() {
  const section = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end end"] });
  const rising = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [220, 0]);
  return (
    <footer className="finale" ref={section}>
      <Marquee className="food-ribbon">
        {ribbon.map((dish) => (
          <li key={dish}>
            <DishTile dish={dish} />
          </li>
        ))}
      </Marquee>
      <motion.div className="sunset" style={{ y: rising }} aria-hidden="true" />
      <motion.div className="finale-copy" {...revealOnScroll}>
        <motion.h2 variants={rise}>Start your potluck today.</motion.h2>
        <motion.div variants={rise}>
          <Button type="button" className="finale-button" onClick={goToCreateForm}>
            Create a potluck
          </Button>
        </motion.div>
      </motion.div>
      <div className="foot-pill">
        <div className="foot-row">
          <span>Potluck Pledge</span>
          <span>Built on AWS</span>
          <a href="https://github.com/Achyuth777/potluck-pledge" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </div>
        <p>{apiModeLabel()}</p>
        <p>Dish photos custom-generated for Potluck Pledge</p>
      </div>
    </footer>
  );
}
