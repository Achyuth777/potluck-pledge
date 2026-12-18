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

export type TransactionFailure = "condition" | "conflict" | "none";

function cancellationCodes(err: unknown): string[] | undefined {
  if (!err || typeof err !== "object" || !("CancellationReasons" in err)) return undefined;
  const reasons = err.CancellationReasons;
  if (!Array.isArray(reasons)) return undefined;
  return reasons.map((reason) => {
    if (reason && typeof reason === "object" && "Code" in reason && typeof reason.Code === "string") {
      return reason.Code;
    }
    return "";
  });
}

// A lost race shows up as a failed condition or as TransactionConflict.
// Conflict means "try again" (409). It must not fall through as a 500.
// A cancellation with no reasons is treated as a condition failure, matching
// the older check that accepted those errors.
export function transactionFailure(err: unknown): TransactionFailure {
  const name = errorName(err);
  if (name === "ConditionalCheckFailedException") return "condition";
  if (name !== "TransactionCanceledException") return "none";
  const codes = cancellationCodes(err);
  if (!codes || codes.length === 0) return "condition";
  if (codes.includes("ConditionalCheckFailed")) return "condition";
  if (codes.includes("TransactionConflict")) return "conflict";
  return "none";
}

export function isConditionalFailure(err: unknown): boolean {
  return transactionFailure(err) === "condition";
}
