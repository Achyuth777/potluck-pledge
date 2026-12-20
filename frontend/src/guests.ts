import { formatEventDate } from "./format";
import type { Item, PotluckEvent } from "./types";

/** Names in a list, with "×2" when the same name is there twice. */
function tally(names: string[]): string {
  const counts = new Map<string, { label: string; count: number }>();
  for (const name of names) {
    const key = name.trim().toLowerCase();
    const seen = counts.get(key);
    if (seen) seen.count += 1;
    else counts.set(key, { label: name.trim(), count: 1 });
  }
  return [...counts.values()].map(({ label, count }) => (count > 1 ? `${label} ×${count}` : label)).join(", ");
}

/** Who is bringing what, in the order they first claimed. */
export function guestDishes(items: Item[]): { name: string; dishes: string }[] {
  const claims = items.flatMap((item) => item.claims.map((claim) => ({ ...claim, dish: item.name })));
  claims.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const guests = new Map<string, { name: string; dishes: string[] }>();
  for (const { guestName, dish } of claims) {
    const key = guestName.trim().toLowerCase();
    const guest = guests.get(key);
    if (guest) guest.dishes.push(dish);
    else guests.set(key, { name: guestName.trim(), dishes: [dish] });
  }
  return [...guests.values()].map(({ name, dishes }) => ({ name, dishes: tally(dishes) }));
}

/**
 * Dishes claimed from this phone, which holds their release tokens.
 * One phone can claim for several people, so a name narrows it to that guest.
 */
export function dishesClaimedHere(items: Item[], tokens: Record<string, string>, guestName = ""): string {
  const guest = guestName.trim().toLowerCase();
  return tally(
    items.flatMap((item) =>
      item.claims
        .filter((claim) => tokens[claim.id] && (!guest || claim.guestName.trim().toLowerCase() === guest))
        .map(() => item.name),
    ),
  );
}

export function coverage(items: Item[]): { spots: number; covered: number } {
  return {
    spots: items.reduce((sum, item) => sum + item.quantity, 0),
    covered: items.reduce((sum, item) => sum + Math.min(item.claimedCount, item.quantity), 0),
  };
}

/** A message for the group chat. WhatsApp shows *text* in bold. Never includes the host link. */
export function groupStatus(event: PotluckEvent, guestUrl: string): string {
  const { spots, covered } = coverage(event.items);
  const claimed = event.items.filter((item) => item.claims.length > 0);
  const open = event.items.filter((item) => item.claimedCount < item.quantity);
  const lines = [`*${event.name}*`, formatEventDate(event.date), "", `*Covered (${covered}/${spots})*`];
  if (claimed.length === 0) lines.push("Nothing yet. Be the first!");
  for (const item of claimed) {
    lines.push(`✅ ${item.name}: ${tally(item.claims.map((claim) => claim.guestName))}`);
  }
  lines.push("", "*Still needed*");
  if (event.items.length === 0) lines.push("The list is coming soon.");
  else if (open.length === 0) lines.push("Nothing. Everything is covered!");
  for (const item of open) lines.push(`• ${item.name}: ${item.quantity - item.claimedCount} more`);
  lines.push("", `Claim a spot: ${guestUrl}`);
  return lines.join("\n");
}
