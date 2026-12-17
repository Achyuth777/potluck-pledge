import { defineConfig } from "vitest/config";

// Tests always talk to DynamoDB Local, never a real AWS account.
const endpoint = process.env.DYNAMODB_ENDPOINT ?? "http://127.0.0.1:8000";

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    hookTimeout: 20000,
    testTimeout: 20000,
    env: {
      AWS_REGION: "ap-south-1",
      AWS_ACCESS_KEY_ID: "local",
      AWS_SECRET_ACCESS_KEY: "local",
      DYNAMODB_ENDPOINT: endpoint,
      TABLE_NAME: process.env.TABLE_NAME ?? "PotluckPledgeTest",
    },
  },
});
