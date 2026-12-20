import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { revealOnScroll, rise, spring } from "../springs";
import { DishTile, type DishName } from "./DishTile";

const orbiting: DishName[] = ["biryani", "salad", "cake", "momos", "pizza", "samosas"];

const guests = [
  ["P", "#ffc07a"],
  ["R", "#a8e0ff"],
  ["M", "#d6f59b"],
  ["Z", "#ffb3d1"],
];

const hover = { whileHover: { y: -6, scale: 1.012, transition: spring } };

export function FeatureBento() {
  const section = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] });
  const tileTilt = useTransform(scrollYProgress, [0, 1], still ? [-4, -4] : [-13, 4]);
  const phoneY = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [50, -30]);
  return (
    <section className="features" ref={section} aria-labelledby="features-heading">
      <h2 id="features-heading">Less chasing, more eating</h2>
      <motion.div className="bento" {...revealOnScroll}>
        <motion.article className="tile orbit-tile" variants={rise} {...hover}>
          <div className="tile-copy">
            <h3>Every dish on one board.</h3>
            <p>See what’s covered and what’s missing at a glance.</p>
          </div>
          <motion.div className="phone" style={{ y: phoneY }} aria-hidden="true">
            <div className="phone-screen">
              <div className="mini-orbit">
                <b>
                  6 of 8<span>covered</span>
                </b>
                <div className="mini-ring">
                  {orbiting.map((dish, index) => (
                    <span key={dish} style={{ "--at": `${index * 60}deg` } as CSSProperties}>
                      <DishTile dish={dish} />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.article>
        <motion.article className="tile guard-tile" variants={rise} {...hover}>
          <div className="tile-copy">
            <h3>One last spot, one winner.</h3>
            <p>Two people tap together. One gets it, and the other hears right away.</p>
          </div>
          <motion.p className="guard-note" style={{ rotate: tileTilt }}>
            <b>Last spot protected</b>
            <span>409 conflict guard</span>
          </motion.p>
        </motion.article>
        <motion.article className="tile sun-tile" variants={rise} {...hover}>
          <h3>No accounts. No tracking.</h3>
          <p>Type your name and pick a dish.</p>
        </motion.article>
        <motion.article className="tile share-tile" variants={rise} {...hover}>
          <div className="avatars" aria-hidden="true">
            {guests.map(([letter, color]) => (
              <span key={letter} style={{ background: color }}>
                {letter}
              </span>
            ))}
          </div>
          <div>
            <h3>Shared in one link.</h3>
            <p>Drop it in the group chat and you’re done.</p>
          </div>
        </motion.article>
        <motion.article className="tile photo-tile" variants={rise} {...hover}>
          <img loading="lazy" decoding="async" src="/dishes/pizza.webp" alt="" width={512} height={512} />
          <h3>Ready in 30 seconds.</h3>
        </motion.article>
      </motion.div>
    </section>
  );
}
