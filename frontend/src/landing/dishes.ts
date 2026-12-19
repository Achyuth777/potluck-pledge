export type OrbitDish = {
  name: string;
  status: string;
  tone: "claimed" | "left";
  icon: "biryani" | "paneer" | "samosa" | "pasta" | "brownie" | "jamun" | "salad" | "chai";
};

export const orbitDishes: OrbitDish[] = [
  { name: "Biryani", status: "Claimed ✓", tone: "claimed", icon: "biryani" },
  { name: "Paneer Tikka", status: "1 left", tone: "left", icon: "paneer" },
  { name: "Samosas", status: "Claimed ✓", tone: "claimed", icon: "samosa" },
  { name: "Pasta", status: "2 left", tone: "left", icon: "pasta" },
  { name: "Brownies", status: "Claimed ✓", tone: "claimed", icon: "brownie" },
  { name: "Gulab Jamun", status: "1 left", tone: "left", icon: "jamun" },
  { name: "Salad", status: "3 left", tone: "left", icon: "salad" },
  { name: "Masala Chai", status: "Claimed ✓", tone: "claimed", icon: "chai" },
];
