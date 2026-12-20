import { dishesClaimedHere } from "../guests";
import { downloadIcs } from "../lib/ics";
import { loadTokens } from "../storage";
import type { PotluckEvent } from "../types";
import { Button } from "./Button";

/** Saves the potluck as a calendar file, with what was claimed on this phone. */
export function CalendarButton({ event, guestName }: { event: PotluckEvent; guestName?: string }) {
  function onClick() {
    downloadIcs({
      id: event.id,
      name: event.name,
      date: event.date,
      url: `${window.location.origin}/e/${event.id}`,
      bringing: dishesClaimedHere(event.items, loadTokens(event.id), guestName),
    });
  }
  return (
    <Button type="button" className="secondary calendar" onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7M12 13v4M10 15h4" />
      </svg>
      Add to calendar
    </Button>
  );
}
