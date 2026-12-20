import { motion, type HTMLMotionProps } from "motion/react";
import { press } from "../springs";

/** A normal button with springy hover and press. Still when disabled. */
export function Button(props: HTMLMotionProps<"button">) {
  return <motion.button {...(props.disabled ? {} : press)} {...props} />;
}
