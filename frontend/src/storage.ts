const nameKey = "potluck-pledge:guest-name";

export function loadGuestName(): string {
  return localStorage.getItem(nameKey) ?? "";
}

export function saveGuestName(name: string): void {
  localStorage.setItem(nameKey, name);
}

function tokenKey(eventId: string): string {
  return `potluck-pledge:tokens:${eventId}`;
}

export function loadTokens(eventId: string): Record<string, string> {
  const raw = localStorage.getItem(tokenKey(eventId));
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const tokens: Record<string, string> = {};
    for (const [claimId, token] of Object.entries(parsed)) {
      if (typeof token === "string") tokens[claimId] = token;
    }
    return tokens;
  } catch {
    return {};
  }
}

export function saveToken(eventId: string, claimId: string, releaseToken: string): void {
  const tokens = loadTokens(eventId);
  tokens[claimId] = releaseToken;
  localStorage.setItem(tokenKey(eventId), JSON.stringify(tokens));
}

export function dropToken(eventId: string, claimId: string): void {
  const tokens = loadTokens(eventId);
  delete tokens[claimId];
  localStorage.setItem(tokenKey(eventId), JSON.stringify(tokens));
}
