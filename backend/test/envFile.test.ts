import { describe, expect, it } from "vitest";
import { applyEnvFile } from "../src/envFile.js";

describe("applyEnvFile", () => {
  it("fills keys that are not already set and skips comments", () => {
    const env: NodeJS.ProcessEnv = { TABLE_NAME: "AlreadySet" };
    applyEnvFile(
      `
        # local overrides
        PORT=3002
        TABLE_NAME=FromFile
        export DYNAMODB_ENDPOINT="http://127.0.0.1:8000"
        NOT A LINE
        =missing
      `,
      env,
    );
    expect(env.PORT).toBe("3002");
    expect(env.TABLE_NAME).toBe("AlreadySet");
    expect(env.DYNAMODB_ENDPOINT).toBe("http://127.0.0.1:8000");
    expect(env.NOT).toBeUndefined();
  });
});
