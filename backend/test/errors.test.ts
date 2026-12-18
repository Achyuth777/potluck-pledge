import { describe, expect, it } from "vitest";
import { transactionFailure } from "../src/errors.js";

function canceled(codes: string[] | undefined): Error {
  const err = new Error("canceled");
  err.name = "TransactionCanceledException";
  if (codes) {
    Object.assign(err, { CancellationReasons: codes.map((Code) => ({ Code })) });
  }
  return err;
}

describe("transaction failures", () => {
  it("treats a failed condition as a condition failure", () => {
    const err = new Error("nope");
    err.name = "ConditionalCheckFailedException";
    expect(transactionFailure(err)).toBe("condition");
    expect(transactionFailure(canceled(["ConditionalCheckFailed", "None"]))).toBe("condition");
  });

  it("treats TransactionConflict as a conflict instead of an unknown error", () => {
    expect(transactionFailure(canceled(["TransactionConflict", "None"]))).toBe("conflict");
    expect(transactionFailure(canceled(["None", "TransactionConflict"]))).toBe("conflict");
  });

  it("prefers the condition when a conflict and a failed condition arrive together", () => {
    expect(transactionFailure(canceled(["ConditionalCheckFailed", "TransactionConflict"]))).toBe("condition");
  });

  it("keeps throttling and unknown errors out of the conflict path", () => {
    expect(transactionFailure(canceled(["ThrottlingError"]))).toBe("none");
    const other = new Error("boom");
    other.name = "InternalServerError";
    expect(transactionFailure(other)).toBe("none");
  });

  it("still treats a cancellation with no reasons as a condition failure", () => {
    expect(transactionFailure(canceled(undefined))).toBe("condition");
    expect(transactionFailure(canceled([]))).toBe("condition");
  });
});
