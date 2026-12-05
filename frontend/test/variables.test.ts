import assert from "node:assert/strict";
import { test } from "node:test";
import { detectVariables } from "@prompt-vault/shared";
import { renderTemplate, tokenizeTemplate } from "../src/lib/variables";

const SAMPLES = [
  "Hello {{name}}",
  "{{ first_name }} and {{last_name}}",
  "{{x}} {{x}} {{y}}",
  "\\{{literal}} and {{real}}",
  "\\\\{{x}}",
  "{{",
  "text {{ unclosed",
  "{{}}",
  "{{1bad}} {{ok}}",
  "{{a {{b}} }}",
  "only }} closers",
  "{{a}}{{b}}{{c}}",
  "line1\n{{c}}\nline2 {{ d }}",
  "{{ spaced name }}",
  "{{" + "n".repeat(51) + "}}",
  "{{" + "n".repeat(50) + "}}",
  ""
];

test("tokenizer agrees with the shared detectVariables() on every sample", () => {
  for (const sample of SAMPLES) {
    const tokens = tokenizeTemplate(sample);
    const names = [...new Set(tokens.flatMap((t) => (t.kind === "variable" ? [t.name] : [])))];
    const malformed = tokens.filter((t) => t.kind === "malformed").map((t) => t.raw);
    const expected = detectVariables(sample);

    assert.deepEqual(names, expected.variables, `variables for ${JSON.stringify(sample)}`);
    assert.deepEqual(malformed, expected.malformed, `malformed for ${JSON.stringify(sample)}`);
  }
});

test("tokens always reassemble to the original template", () => {
  for (const sample of SAMPLES) {
    assert.equal(tokenizeTemplate(sample).map((t) => t.raw).join(""), sample);
  }
});

test("renderTemplate fills known values, including spaced placeholders", () => {
  assert.equal(
    renderTemplate("Explain {{topic}} in {{ language }}.", { topic: "closures", language: "JavaScript" }),
    "Explain closures in JavaScript."
  );
});

test("renderTemplate leaves missing or empty values as placeholders", () => {
  assert.equal(renderTemplate("A {{a}} B {{b}}", { a: "1", b: "" }), "A 1 B {{b}}");
  assert.equal(renderTemplate("A {{a}}", {}), "A {{a}}");
});

test("renderTemplate repeats a value and renders escaped openers as literal braces", () => {
  assert.equal(renderTemplate("{{x}}-{{x}}", { x: "v" }), "v-v");
  assert.equal(renderTemplate("\\{{keep}} {{x}}", { x: "v", keep: "no" }), "{{keep}} v");
});

test("renderTemplate does not re-expand placeholders inside substituted values", () => {
  assert.equal(renderTemplate("{{a}} {{b}}", { a: "{{b}}", b: "B" }), "{{b}} B");
});
