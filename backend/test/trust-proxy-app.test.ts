import assert from "node:assert/strict";
import { test } from "node:test";

// env.ts reads and freezes process.env on first import, and node:test runs each
// file in its own process, so the value must be set before the dynamic import.
process.env.TRUST_PROXY = "2";
const { createApp } = await import("../src/app.js");

test("createApp applies the validated TRUST_PROXY hop count", () => {
  assert.equal(createApp().get("trust proxy"), 2);
});
