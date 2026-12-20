import type { DishName } from "./components/DishTile";
import type { Category, Item } from "./types";

// What the boards show for an item. It is worked out from the item's name on
// this screen only. The API still stores the Kind the host picked.

export const kinds = ["Mains", "Snacks", "Desserts", "Drinks", "Supplies", "Other"] as const;
export type Kind = (typeof kinds)[number];

const kindWords: [Kind, string][] = [
  [
    "Mains",
    "biryanis?|pizzas?|pastas?|salads?|rice|pulao|dals?|rotis?|naans?|parathas?|curry|curries|paneer|chole|rajma|sabzi|noodles?|maggi|ramen|chowmein|burgers?|idlis?|dosas?|sambar|poha|upma|khichdi|soups?|lasagnas?|tacos?|burritos?|chicken|mutton|fish|eggs?|omelettes?|pav bhaji|bhature|puris?|raita|koftas?|masala|korma|thali|bread|fruits?|turkey|chutney|pickle|saag",
  ],
  [
    "Snacks",
    "samosas?|momos?|chips|crisps?|nachos|popcorn|pakoras?|pakodas?|rolls?|sandwich|sandwiches|fries|cutlets?|tikkas?|kebabs?|kababs?|chaat|pani puris?|golgappas?|bhel puri|namkeen|nuts|peanuts|corn|dhokla|vadas?|vada pav|nuggets|wings|dips?|hummus|crackers|murukku|makhana|snacks?",
  ],
  [
    "Desserts",
    "cakes?|cheesecakes?|cupcakes?|brownies?|cookies?|gulab jamuns?|jamuns?|kheer|halwa|laddoos?|ladoos?|laddus?|barfi|burfi|jalebis?|rasgullas?|rasmalai|ice ?creams?|kulfi|puddings?|pies?|tarts?|donuts?|doughnuts?|chocolates?|sweets|mithai|custard|payasam|pastry|pastries|muffins?|desserts?",
  ],
  [
    "Drinks",
    "chai|tea|coffee|espresso|latte|juices?|lassi|cola|coke|pepsi|sodas?|water|lemonade|nimbu pani|jaljeera|milkshakes?|shakes?|smoothies?|mocktails?|wine|beers?|sharbat|buttermilk|chaas|thandai|punch|hot chocolate|drinks?",
  ],
  [
    "Supplies",
    "plates?|bowls|cups?|glass|glasses|spoons?|forks?|knife|knives|cutlery|utensils?|napkins?|tissues?|chairs?|tables?|tablecloths?|speakers?|lights?|lamps?|candles?|diyas?|decorations?|balloons?|games?|cards?|ice box|cooler|mats?|bags?|foil|cutter|stand|trays?|projector|banner|gifts?",
  ],
];

const photoWords: [DishName, string][] = [
  ["biryani", "biryanis?"],
  ["gulab-jamun", "gulab ?jamuns?"],
  ["momos", "momos?"],
  ["samosas", "samosas?"],
  ["pizza", "pizzas?"],
  ["cake", "cakes?|cheesecakes?|cupcakes?"],
  ["salad", "salads?"],
  ["pasta", "pastas?"],
  ["brownies", "brownies?"],
  // Paneer also answers to "masala", so it goes last. The word nearest the end of a name wins.
  ["noodles", "noodles?|maggi|ramen|chowmein"],
  ["chai", "chai|tea"],
  ["coffee", "coffee|espresso|latte|filter"],
  ["idli", "idlis?|dosas?|sambar|vadas?"],
  ["chips", "chips?|nachos?|crisps?|snacks?"],
  ["drinks", "drinks?|cola|sodas?|juices?|coke|pepsi|cooler"],
  ["plates", "plates?|cups?|napkins?|tissues?|cutlery|utensils?"],
  ["speaker", "speakers?|music|bluetooth|aux"],
  ["paneer", "paneer|curry|curries|masala|tikkas?|butter"],
];

type Match<T> = { value: T; start: number; end: number };

// The last word names the thing: "cake plates" are plates and "coffee cake" is cake.
// On a tie the longer match wins, so "pani puri" beats "puri".
function lastMatch<T>(name: string, words: [T, string][]): Match<T> | undefined {
  let best: Match<T> | undefined;
  for (const [value, pattern] of words) {
    for (const found of name.matchAll(new RegExp(`\\b(?:${pattern})\\b`, "g"))) {
      const start = found.index;
      const end = start + found[0].length;
      if (!best || end > best.end || (end === best.end && start < best.start)) best = { value, start, end };
    }
  }
  return best;
}

/** "Plates for the cake" is about plates, so anything after a joining word is ignored. */
function mainPart(name: string): string {
  const clean = name.toLowerCase().replace(/[-_\s]+/g, " ").trim();
  return clean.split(/ (?:for|with|and|&) |[(,+/]/)[0] ?? clean;
}

const fallback: Record<Category, Kind> = { dish: "Mains", snack: "Snacks", supply: "Supplies", other: "Other" };

export function itemKind(item: Pick<Item, "name" | "category">): Kind {
  // The form starts on "Dish", so "Supply" is a choice the host made on purpose.
  if (item.category === "supply") return "Supplies";
  return lastMatch(mainPart(item.name), kindWords)?.value ?? fallback[item.category];
}

/** A studio photo, when the last thing the name mentions has one. */
export function itemPhoto(item: Pick<Item, "name">): DishName | undefined {
  const name = mainPart(item.name);
  const photo = lastMatch(name, photoWords);
  const thing = lastMatch(name, kindWords);
  return photo && (!thing || photo.end >= thing.end) ? photo.value : undefined;
}

export type MenuItem = { name: string; quantity: number; category: Category };
export type Template = { name: string; items: MenuItem[] };

function menu(...items: [string, number, Category][]): MenuItem[] {
  return items.map(([name, quantity, category]) => ({ name, quantity, category }));
}

export const templates: Template[] = [
  {
    name: "Diwali Dinner",
    items: menu(
      ["Biryani", 2, "dish"],
      ["Paneer butter masala", 2, "dish"],
      ["Samosas", 3, "snack"],
      ["Gulab jamun", 2, "dish"],
      ["Salad", 1, "dish"],
      ["Masala chai", 1, "other"],
      ["Paper plates", 2, "supply"],
    ),
  },
  {
    name: "Office Farewell",
    items: menu(
      ["Pizza", 3, "dish"],
      ["Pasta", 2, "dish"],
      ["Samosas", 2, "snack"],
      ["Cake", 1, "dish"],
      ["Cold drinks", 2, "other"],
      ["Paper plates", 1, "supply"],
      ["Speaker", 1, "supply"],
    ),
  },
  {
    name: "Hostel Night",
    items: menu(
      ["Momos", 3, "snack"],
      ["Pizza", 2, "dish"],
      ["Masala noodles", 2, "dish"],
      ["Chips", 2, "snack"],
      ["Brownies", 2, "dish"],
      ["Cola", 2, "other"],
      ["Paper cups", 1, "supply"],
    ),
  },
  {
    name: "Sunday Brunch",
    items: menu(
      ["Idli sambar", 2, "dish"],
      ["Pasta", 1, "dish"],
      ["Salad", 1, "dish"],
      ["Brownies", 1, "dish"],
      ["Filter coffee", 2, "other"],
      ["Orange juice", 1, "other"],
      ["Napkins", 1, "supply"],
    ),
  },
];
