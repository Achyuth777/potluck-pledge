import type { ReactNode } from "react";

export type DishName =
  | "biryani"
  | "brownies"
  | "cake"
  | "gulab-jamun"
  | "momos"
  | "pasta"
  | "pizza"
  | "salad"
  | "samosas";

/** A glossy photo tile. Decoration only: the dish is always named in text as well. */
export function DishTile({ dish, className = "", children }: {
  dish: DishName;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span className={`dish-tile ${className}`}>
      <img src={`/dishes/${dish}.webp`} alt="" width={512} height={512} decoding="async" draggable={false} />
      {children}
    </span>
  );
}
