import assert from "node:assert/strict";
import { test } from "node:test";

// An explicitly empty value also stops dotenv from loading TRUST_PROXY from a local .env file.
process.env.TRUST_PROXY = "";
const { createApp } = await import("../src/app.js");

test("without TRUST_PROXY the app trusts no proxy (existing behaviour is unchanged)", () => {
  assert.equal(createApp().get("trust proxy"), false);
});
