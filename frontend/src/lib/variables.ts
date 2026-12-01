/**
 * Display and rendering helpers for {{variable}} templates.
 *
 * Which names count as variables for SAVING is decided by detectVariables() from
 * @prompt-vault/shared (the same function the backend uses). The tokenizer below
 * follows the exact same scanning rules so highlighting never disagrees with it;
 * test/variables.test.ts cross-checks the two on many templates.
 */

// Same pattern as shared/src/variables.ts and the backend's variable schema.
export const VARIABLE_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]{0,49}$/;

export type TemplateToken =
  | { kind: "text"; raw: string }
  | { kind: "escaped"; raw: string }
  | { kind: "variable"; raw: string; name: string }
  | { kind: "malformed"; raw: string };

export function tokenizeTemplate(template: string): TemplateToken[] {
  const tokens: TemplateToken[] = [];
  let text = "";
  let index = 0;

  const flush = (): void => {
    if (text !== "") {
      tokens.push({ kind: "text", raw: text });
      text = "";
    }
  };

  while (index < template.length) {
    if (template.startsWith("\\{{", index)) {
      flush();
      tokens.push({ kind: "escaped", raw: "\\{{" });
      index += 3;
      continue;
    }

    if (!template.startsWith("{{", index)) {
      text += template.charAt(index);
      index += 1;
      continue;
    }

    const closingIndex = template.indexOf("}}", index + 2);
    flush();

    if (closingIndex === -1) {
      tokens.push({ kind: "malformed", raw: template.slice(index) });
      break;
    }

    const raw = template.slice(index, closingIndex + 2);
    const candidate = template.slice(index + 2, closingIndex).trim();

    if (candidate.includes("{{") || !VARIABLE_NAME_PATTERN.test(candidate)) {
      tokens.push({ kind: "malformed", raw });
    } else {
      tokens.push({ kind: "variable", raw, name: candidate });
    }
    index = closingIndex + 2;
  }

  flush();
  return tokens;
}

/**
 * Fills placeholders with `values`. A placeholder whose value is missing or empty
 * is left untouched, and an escaped opener (\{{) renders as a literal "{{".
 */
export function renderTemplate(template: string, values: Readonly<Record<string, string>>): string {
  return tokenizeTemplate(template)
    .map((token) => {
      switch (token.kind) {
        case "escaped":
          return "{{";
        case "variable": {
          const value = values[token.name];
          return value !== undefined && value !== "" ? value : token.raw;
        }
        default:
          return token.raw;
      }
    })
    .join("");
}
