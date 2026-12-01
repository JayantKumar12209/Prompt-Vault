import assert from "node:assert/strict";
import { test } from "node:test";
import { getPageWindow } from "../src/lib/pagination";

test("small page counts show every page", () => {
  assert.deepEqual(getPageWindow(1, 1), [1]);
  assert.deepEqual(getPageWindow(2, 4), [1, 2, 3, 4]);
});

test("no pages when there are no results", () => {
  assert.deepEqual(getPageWindow(1, 0), []);
});

test("long ranges collapse with ellipses around the current page", () => {
  assert.deepEqual(getPageWindow(1, 20), [1, 2, "ellipsis", 20]);
  assert.deepEqual(getPageWindow(10, 20), [1, "ellipsis", 9, 10, 11, "ellipsis", 20]);
  assert.deepEqual(getPageWindow(20, 20), [1, "ellipsis", 19, 20]);
});

test("a gap of exactly one page is filled instead of using an ellipsis", () => {
  assert.deepEqual(getPageWindow(4, 8), [1, 2, 3, 4, 5, "ellipsis", 8]);
  assert.deepEqual(getPageWindow(5, 8), [1, "ellipsis", 4, 5, 6, 7, 8]);
});
