import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { revealOnScroll, rise, spring } from "../springs";
import { BoardScreen, LiveScreen, RaceScreen, ShareScreen } from "./PhoneScreens";

type Story = { id: string; title: string; text: string; summary: string; screen: ReactNode };

// Each screen is a drawing of the app with sample data. Screen readers get the summary.
const stories: Story[] = [
  {
    id: "board",
    title: "Host board",
    text: "See what’s covered and what’s still missing, without scrolling through the chat.",
    summary: "The host board shows 5 of 8 spots covered, with samosas and brownies still needed.",
    screen: <BoardScreen />,
  },
  {
    id: "share",
    title: "One-tap WhatsApp share",
    text: "The invite is written for you. Pick the group and send it.",
    summary: "A WhatsApp message with the potluck name and the guest link, ready to send to a group.",
    screen: <ShareScreen />,
  },
  {
    id: "race",
    title: "Last-spot race guard",
    text: "Two guests tap the last spot together. DynamoDB saves one claim and refuses the other.",
    summary: "Priya and Rahul both tap the last cake spot. Priya gets it. Rahul is told it is already fully claimed.",
    screen: <RaceScreen />,
  },
  {
    id: "live",
    title: "Live auto-refresh",
    text: "The board checks for new claims every 5 seconds while it’s open.",
    summary: "Meera claims samosas, and the host board moves from 5 to 6 of 8 spots covered without a refresh.",
    screen: <LiveScreen />,
  },
];

export function PhoneShowcase() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent) {
    const last = stories.length - 1;
    let next: number;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = active === last ? 0 : active + 1;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = active === 0 ? last : active - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section className="showcase" aria-labelledby="showcase-heading">
      <motion.div className="showcase-inner" {...revealOnScroll}>
        <motion.div className="showcase-copy" variants={rise}>
          <h2 id="showcase-heading">The whole potluck, in one link</h2>
          <div className="stories" role="tablist" aria-label="What the app does" aria-orientation="vertical">
            {stories.map((story, index) => (
              <button
                key={story.id}
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`story-${story.id}`}
                className="story"
                aria-selected={index === active}
                aria-controls={`screen-${story.id}`}
                tabIndex={index === active ? 0 : -1}
                onClick={() => setActive(index)}
                onKeyDown={onKeyDown}
              >
                {index === active ? (
                  <motion.span layoutId="story-pill" className="story-pill" style={{ borderRadius: 20 }} transition={spring} />
                ) : null}
                <span className="story-title">{story.title}</span>
                <span className="story-text">
                  <span>{story.text}</span>
                </span>
              </button>
            ))}
          </div>
        </motion.div>
        <motion.div className="phone" variants={rise}>
          <div className="phone-screen">
            {stories.map((story, index) => (
              <motion.div
                key={story.id}
                role="tabpanel"
                initial={false}
                animate={index === active ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: 36, scale: 0.95 }}
                transition={spring}
                id={`screen-${story.id}`}
                aria-labelledby={`story-${story.id}`}
                className={index === active ? "screen active" : "screen"}
              >
                <p className="sr-only">{story.summary}</p>
                <div className="screen-body" aria-hidden="true">
                  {story.screen}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
