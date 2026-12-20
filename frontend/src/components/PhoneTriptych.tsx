import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type ReactNode } from "react";
import { revealOnScroll, rise, spring } from "../springs";
import { ClaimScreen, CreateScreen, Phone, ShareScreen } from "./PhoneScreens";

type Step = { title: string; text: string; screen: ReactNode; tilt: number; drift: [number, number] };

const steps: Step[] = [
  {
    title: "Create",
    text: "Name the potluck, then list the dishes and how many you need.",
    screen: <CreateScreen />,
    tilt: -5,
    drift: [24, -44],
  },
  {
    title: "Share",
    text: "Send one WhatsApp link. Nobody has to log in.",
    screen: <ShareScreen />,
    tilt: 0,
    drift: [0, -50],
  },
  {
    title: "Claim",
    text: "Guests claim dishes live, with no doubles.",
    screen: <ClaimScreen />,
    tilt: 5,
    drift: [32, -36],
  },
];

export function PhoneTriptych() {
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] });
  return (
    <section className="triptych" ref={section} aria-labelledby="triptych-heading">
      <h2 id="triptych-heading">From empty list to full table</h2>
      <motion.ol {...revealOnScroll}>
        {steps.map((step, index) => (
          <StepPhone key={step.title} step={step} number={index + 1} progress={scrollYProgress} />
        ))}
      </motion.ol>
    </section>
  );
}

function StepPhone({ step, number, progress }: { step: Step; number: number; progress: MotionValue<number> }) {
  const still = useReducedMotion();
  const y = useTransform(progress, [0, 1], still ? [0, 0] : step.drift);
  return (
    <motion.li variants={rise}>
      <motion.div style={{ y }}>
        <motion.div
          className="tilted"
          variants={{ hidden: { rotate: 0 }, shown: { rotate: step.tilt, transition: spring } }}
        >
          <Phone>{step.screen}</Phone>
        </motion.div>
      </motion.div>
      <div className="step-label">
        <span className="step-number">{number}</span>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
      </div>
    </motion.li>
  );
}
