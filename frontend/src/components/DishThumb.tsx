import { itemKind, itemPhoto, type Kind } from "../menu";
import type { Item } from "../types";
import { DishTile } from "./DishTile";

const icons: Record<Kind, string> = {
  Mains: "M4 12h16a8 8 0 0 1-5 7.4V21H9v-1.6A8 8 0 0 1 4 12zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4",
  Snacks: "M12 4 3.5 18.5h17zM9.5 14.5h.01M14 15.5h.01M12 11h.01",
  Desserts: "M5 11h14l-2 9H7zM6 11a6 6 0 0 1 12 0M12 5V3",
  Drinks: "M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h2a2 2 0 0 1 0 5h-2M9 6V3M12.5 6V3",
  Supplies: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  Other: "M4 10h16v10H4zM3 6h18v4H3zM12 6v14M12 6C8 6 8 3 9.5 3S12 4 12 6c0-2 1-3 2.5-3S16 6 12 6",
};

/** The studio photo for a known dish, or an icon for its kind. The name is always beside it. */
export function DishThumb({ item }: { item: Item }) {
  const photo = itemPhoto(item);
  if (photo) return <DishTile dish={photo} className="thumb" />;
  return (
    <span className="thumb thumb-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d={icons[itemKind(item)]} />
      </svg>
    </span>
  );
}
