import assert from "node:assert/strict";
import { test } from "node:test";
import { detectVariables } from "@prompt-vault/shared";
import type { PromptDetail } from "../src/api/types";
import {
  buildPromptPayload,
  emptyPromptForm,
  formFromPrompt,
  validatePromptForm,
  type PromptFormState
} from "../src/lib/promptForm";

const form = (patch: Partial<PromptFormState> = {}): PromptFormState => ({
  ...emptyPromptForm(),
  title: "Explain",
  template: "Explain {{topic}} using {{language}}.",
  ...patch
});

test("payload sends null for empty optional fields and only detected variables", () => {
  const state = form({
    description: "   ",
    tags: ["learning"],
    variableDefs: {
      topic: { description: " The concept ", defaultValue: "", required: true },
      language: { description: "", defaultValue: "C++", required: false },
      removed: { description: "stale", defaultValue: "x", required: true }
    }
  });

  const payload = buildPromptPayload(state, detectVariables(state.template).variables);

  assert.deepEqual(payload, {
    title: "Explain",
    description: null,
    template: "Explain {{topic}} using {{language}}.",
    categoryId: null,
    tags: ["learning"],
    variables: [
      { name: "topic", description: "The concept", defaultValue: null, required: true },
      { name: "language", description: null, defaultValue: "C++", required: false }
    ]
  });
});

test("detected variables without settings get the backend's defaults (required, no default)", () => {
  const payload = buildPromptPayload(form(), ["topic"]);
  assert.deepEqual(payload.variables, [
    { name: "topic", description: null, defaultValue: null, required: true }
  ]);
});

test("categoryId '' becomes null and a real id is kept", () => {
  assert.equal(buildPromptPayload(form({ categoryId: "" }), []).categoryId, null);
  assert.equal(buildPromptPayload(form({ categoryId: "c1" }), []).categoryId, "c1");
});

test("formFromPrompt and buildPromptPayload round-trip without inventing changes", () => {
  const prompt: PromptDetail = {
    id: "p1", userId: "u1", categoryId: "c1", title: "T", description: null, tags: ["a"],
    currentVersionId: "v1", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
    category: null,
    currentVersion: {
      id: "v1", promptId: "p1", versionNumber: 1, template: "Hi {{name}}", changeNote: null,
      createdAt: "2026-01-01T00:00:00Z",
      variables: [{ id: "x", versionId: "v1", name: "name", description: null, defaultValue: "Sam", required: false }]
    },
    versions: []
  };

  const state = formFromPrompt(prompt);
  const payload = buildPromptPayload(state, detectVariables(state.template).variables);

  assert.equal(payload.title, "T");
  assert.equal(payload.description, null);
  assert.equal(payload.categoryId, "c1");
  assert.deepEqual(payload.variables, [
    { name: "name", description: null, defaultValue: "Sam", required: false }
  ]);
});

test("validatePromptForm accepts a valid form", () => {
  const state = form();
  assert.deepEqual(validatePromptForm(state, detectVariables(state.template)), {});
});

test("validatePromptForm reports missing title and template", () => {
  const errors = validatePromptForm(form({ title: "  ", template: " " }), { variables: [], malformed: [] });
  assert.ok(errors.title);
  assert.ok(errors.template);
});

test("validatePromptForm enforces backend length limits", () => {
  const none = { variables: [], malformed: [] };
  assert.ok(validatePromptForm(form({ title: "t".repeat(201) }), none).title);
  assert.ok(validatePromptForm(form({ description: "d".repeat(1001) }), none).description);
  assert.ok(validatePromptForm(form({ template: "x".repeat(50_001) }), none).template);
  assert.ok(validatePromptForm(form({ tags: Array.from({ length: 21 }, (_, i) => `t${i}`) }), none).tags);
  assert.ok(validatePromptForm(form({ tags: ["x".repeat(31)] }), none).tags);
});

test("validatePromptForm blocks malformed placeholders before they reach the server", () => {
  const state = form({ template: "Hello {{1bad}}" });
  const errors = validatePromptForm(state, detectVariables(state.template));
  assert.match(errors.template ?? "", /malformed/i);
});

test("validatePromptForm checks variable metadata for detected variables only", () => {
  const state = form({
    variableDefs: {
      topic: { description: "d".repeat(301), defaultValue: "", required: true },
      stale: { description: "d".repeat(999), defaultValue: "", required: true }
    }
  });
  const errors = validatePromptForm(state, detectVariables(state.template));
  assert.match(errors.variables ?? "", /topic/);

  const fine = form({ variableDefs: { stale: { description: "d".repeat(999), defaultValue: "", required: true } } });
  assert.equal(validatePromptForm(fine, detectVariables(fine.template)).variables, undefined);
});
