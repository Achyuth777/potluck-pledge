import type { ReactNode } from "react";

export type DishName =
  | "biryani"
  | "brownies"
  | "cake"
  | "chai"
  | "chips"
  | "coffee"
  | "drinks"
  | "gulab-jamun"
  | "idli"
  | "momos"
  | "noodles"
  | "paneer"
  | "pasta"
  | "pizza"
  | "plates"
  | "salad"
  | "samosas"
  | "speaker";

/** A glossy photo tile. Decoration only: the dish is always named in text as well. */
export function DishTile({ dish, className = "", eager = false, children }: {
  dish: DishName;
  className?: string;
  /** Load at once. Only for tiles in the first screen, such as the hero. */
  eager?: boolean;
  children?: ReactNode;
}) {
  return (
    <span className={`dish-tile ${className}`}>
      <img
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        src={`/dishes/${dish}.webp`}
        alt=""
        width={512}
        height={512}
        draggable={false}
      />
      {children}
    </span>
  );
}
