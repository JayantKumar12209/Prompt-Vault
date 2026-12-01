import assert from "node:assert/strict";
import { test } from "node:test";
import { addTags, MAX_TAG_LENGTH, MAX_TAGS } from "../src/lib/tags";

test("splits on commas and newlines, trims, and ignores empty entries", () => {
  assert.deepEqual(addTags([], " ai, writing ,,\nseo ").tags, ["ai", "writing", "seo"]);
});

test("duplicates are ignored silently", () => {
  const result = addTags(["ai"], "ai, ai, new");
  assert.deepEqual(result.tags, ["ai", "new"]);
  assert.equal(result.error, null);
});

test("over-long tags are skipped and reported", () => {
  const result = addTags([], `ok, ${"x".repeat(MAX_TAG_LENGTH + 1)}`);
  assert.deepEqual(result.tags, ["ok"]);
  assert.match(result.error ?? "", /at most 30/);
});

test("the tag count is capped", () => {
  const existing = Array.from({ length: MAX_TAGS }, (_, i) => `t${i}`);
  const result = addTags(existing, "one-more");
  assert.equal(result.tags.length, MAX_TAGS);
  assert.match(result.error ?? "", /up to 20/);
});
