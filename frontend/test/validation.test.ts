import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasErrors,
  validateCategoryName,
  validateCollection,
  validateEmail,
  validateLogin,
  validateRegister
} from "../src/lib/validation";

test("validateEmail", () => {
  assert.equal(validateEmail("user@example.com"), undefined);
  assert.equal(validateEmail("  user@example.com  "), undefined);
  assert.ok(validateEmail(""));
  assert.ok(validateEmail("no-at-sign"));
  assert.ok(validateEmail("a@b"));
  assert.ok(validateEmail(`${"a".repeat(250)}@x.co`));
});

test("validateLogin requires an email and a password", () => {
  assert.deepEqual(validateLogin({ email: "a@b.co", password: "x" }), {});
  const errors = validateLogin({ email: "", password: "" });
  assert.ok(errors.email && errors.password);
});

test("validateRegister enforces the backend's 10-128 character password rule", () => {
  const base = { displayName: "", email: "a@b.co", password: "0123456789", confirmPassword: "0123456789" };
  assert.equal(hasErrors(validateRegister(base)), false);

  assert.ok(validateRegister({ ...base, password: "short", confirmPassword: "short" }).password);
  const long = "x".repeat(129);
  assert.ok(validateRegister({ ...base, password: long, confirmPassword: long }).password);
  assert.ok(validateRegister({ ...base, confirmPassword: "different-123" }).confirmPassword);
  assert.ok(validateRegister({ ...base, displayName: "n".repeat(101) }).displayName);
});

test("validateCategoryName: 1-50 characters after trimming", () => {
  assert.equal(validateCategoryName("Writing"), undefined);
  assert.ok(validateCategoryName("   "));
  assert.ok(validateCategoryName("x".repeat(51)));
  assert.equal(validateCategoryName("x".repeat(50)), undefined);
});

test("validateCollection: name 1-100, description up to 500", () => {
  assert.deepEqual(validateCollection({ name: "Work", description: "" }), {});
  assert.ok(validateCollection({ name: "", description: "" }).name);
  assert.ok(validateCollection({ name: "x".repeat(101), description: "" }).name);
  assert.ok(validateCollection({ name: "ok", description: "d".repeat(501) }).description);
});
