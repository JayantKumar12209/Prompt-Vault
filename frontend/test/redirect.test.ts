import assert from "node:assert/strict";
import { test } from "node:test";
import { getRedirectTarget } from "../src/auth/redirect";

test("returns the requested same-site path", () => {
  assert.equal(getRedirectTarget({ from: "/prompts?page=2" }), "/prompts?page=2");
});

test("falls back to the dashboard for missing or unsafe targets", () => {
  for (const state of [null, undefined, {}, { from: 5 }, { from: "https://evil.example" }, { from: "//evil.example" }, { from: "/\\evil.example" }, { from: "javascript:alert(1)" }]) {
    assert.equal(getRedirectTarget(state), "/");
  }
});
