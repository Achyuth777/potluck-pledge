import type { Category } from "./types";

const labels: Record<Category, string> = {
  dish: "Dish",
  snack: "Snack",
  supply: "Supply",
  other: "Other",
};

export function categoryLabel(category: Category): string {
  return labels[category];
}

export function formatEventDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
