import assert from "node:assert/strict";
import { test } from "node:test";
import { formatRelativeTime } from "../src/lib/format";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

test("formatRelativeTime", () => {
  assert.equal(formatRelativeTime(ago(10_000), NOW), "just now");
  assert.equal(formatRelativeTime(ago(MINUTE), NOW), "1 minute ago");
  assert.equal(formatRelativeTime(ago(5 * MINUTE), NOW), "5 minutes ago");
  assert.equal(formatRelativeTime(ago(HOUR), NOW), "1 hour ago");
  assert.equal(formatRelativeTime(ago(3 * DAY), NOW), "3 days ago");
});

test("formatRelativeTime tolerates clock skew and bad input", () => {
  assert.equal(formatRelativeTime(new Date(NOW + 5 * MINUTE).toISOString(), NOW), "just now");
  assert.equal(formatRelativeTime("not a date", NOW), "");
});

test("formatRelativeTime falls back to a calendar date after a week", () => {
  const result = formatRelativeTime(ago(30 * DAY), NOW);
  assert.ok(result.length > 0 && !result.includes("ago"));
});
