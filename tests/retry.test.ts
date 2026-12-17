import assert from "node:assert/strict";
import test from "node:test";
import { withRetry } from "../lib/retry";

test("withRetry retries failed operations and returns the successful result", async () => {
  let calls = 0;
  const result = await withRetry(async () => {
    calls++;
    if (calls < 3) throw new Error("temporary failure");
    return "delivered";
  }, { attempts: 3, delayMs: 0 });
  assert.equal(result, "delivered");
  assert.equal(calls, 3);
});

test("withRetry stops immediately for non-retryable failures", async () => {
  let calls = 0;
  await assert.rejects(() => withRetry(async () => {
    calls++;
    throw new Error("permanent failure");
  }, { attempts: 3, delayMs: 0, shouldRetry: () => false }), /permanent failure/);
  assert.equal(calls, 1);
});
