import { motion } from "motion/react";
import { useState } from "react";
import { revealOnScroll, rise } from "../springs";
import { Marquee } from "./Marquee";

const occasions = [
  "Lohri on the terrace",
  "Hostel farewell",
  "Diwali dinner",
  "Office potluck",
  "Sunday brunch",
  "Game night",
  "Housewarming",
];

export function OccasionMarquee() {
  return (
    <Marquee className="occasions">
      {occasions.map((occasion) => (
        <li key={occasion}>{occasion}</li>
      ))}
    </Marquee>
  );
}

const questions = [
  {
    id: "account",
    question: "Do guests need an account?",
    answer: "No. They open your link, type their name and tap “I’ll bring this”. You don’t need an account either.",
  },
  {
    id: "race",
    question: "What happens if two people claim the last spot at the exact same time?",
    answer:
      "One of them gets it. The check and the save are a single DynamoDB transaction, so the second claim is refused and that guest is told the item is already fully claimed.",
  },
  {
    id: "release",
    question: "Can a guest release a dish if plans change?",
    answer:
      "Yes. They tap “Release my claim” on the same phone and browser they used to claim it, and the spot opens up for someone else.",
  },
  {
    id: "private",
    question: "How does the host board stay private?",
    answer:
      "You get a separate host link with a secret key in it, and only that link can change the list. Keep it to yourself and share the guest link. Anyone with the guest link can see the list and the names on it.",
  },
  {
    id: "live",
    question: "Does the page update without refreshing?",
    answer: "Yes. The host board and the guest page check for changes every 5 seconds while they’re open on screen.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<string | null>(questions[0].id);
  return (
    <motion.section className="faq" aria-labelledby="faq-heading" {...revealOnScroll}>
      <motion.h2 id="faq-heading" variants={rise}>
        Before you send the link
      </motion.h2>
      <motion.div className="faq-list" variants={rise}>
        {questions.map(({ id, question, answer }) => (
          <div key={id} className={open === id ? "faq-item open" : "faq-item"}>
            <h3>
              <button
                type="button"
                id={`faq-${id}`}
                aria-expanded={open === id}
                aria-controls={`answer-${id}`}
                onClick={() => setOpen(open === id ? null : id)}
              >
                {question}
                <span className="faq-mark" aria-hidden="true" />
              </button>
            </h3>
            <div className="faq-answer" id={`answer-${id}`} role="region" aria-labelledby={`faq-${id}`}>
              <p>{answer}</p>
            </div>
          </div>
        ))}
      </motion.div>
    </motion.section>
  );
}
