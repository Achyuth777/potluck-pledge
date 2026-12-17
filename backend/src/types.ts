export const CATEGORIES = ["dish", "snack", "supply", "other"] as const;

export type Category = (typeof CATEGORIES)[number];

export type PublicClaim = {
  id: string;
  guestName: string;
  createdAt: string;
};

export type PublicItem = {
  id: string;
  name: string;
  quantity: number;
  category: Category;
  claimedCount: number;
  claims: PublicClaim[];
};

export type PublicEvent = {
  id: string;
  name: string;
  date: string;
  hostName: string;
  items: PublicItem[];
};

export type ApiEvent = {
  rawPath: string;
  headers?: Record<string, string | undefined>;
  requestContext: { http: { method: string } };
  body?: string | null;
  isBase64Encoded?: boolean;
};

export type HttpResult = {
  statusCode: number;
  headers?: Record<string, string>;
  body?: string;
};
