// Keep these in step with backend/src/types.ts. They are the JSON the API returns.

export type Category = "dish" | "snack" | "supply" | "other";

export type Claim = {
  id: string;
  guestName: string;
  createdAt: string;
};

export type Item = {
  id: string;
  name: string;
  quantity: number;
  category: Category;
  claimedCount: number;
  claims: Claim[];
};

export type PotluckEvent = {
  id: string;
  name: string;
  date: string;
  hostName: string;
  items: Item[];
  isHost?: boolean;
};

export type CreatedEvent = {
  event: PotluckEvent;
  adminToken: string;
};

export type ClaimResult = {
  claim: Claim & { releaseToken: string };
};
