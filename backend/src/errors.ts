export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function errorName(err: unknown): string {
  if (err && typeof err === "object" && "name" in err) return String(err.name);
  return "";
}

// A lost race on a conditional write or a transaction shows up as one of these.
export function isConditionalFailure(err: unknown): boolean {
  const name = errorName(err);
  if (name === "ConditionalCheckFailedException") return true;
  if (name !== "TransactionCanceledException") return false;
  if (!err || typeof err !== "object" || !("CancellationReasons" in err)) return true;
  const reasons = err.CancellationReasons;
  if (!Array.isArray(reasons) || reasons.length === 0) return true;
  return reasons.some((reason) => {
    return Boolean(
      reason &&
        typeof reason === "object" &&
        "Code" in reason &&
        reason.Code === "ConditionalCheckFailed",
    );
  });
}
