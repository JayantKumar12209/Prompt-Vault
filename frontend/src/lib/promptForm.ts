import type { PromptDetail, PromptInput } from "../api/types";
import type { FieldErrors } from "./validation";
import { MAX_TAG_LENGTH, MAX_TAGS } from "./tags";

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 1000;
export const TEMPLATE_MAX = 50_000;
export const VARIABLE_DESCRIPTION_MAX = 300;
export const VARIABLE_DEFAULT_MAX = 10_000;

export interface VariableDraft {
  description: string;
  defaultValue: string;
  required: boolean;
}

/** Same default the backend applies to a newly detected variable. */
export const DEFAULT_VARIABLE_DRAFT: VariableDraft = {
  description: "",
  defaultValue: "",
  required: true
};

export interface PromptFormState {
  title: string;
  description: string;
  template: string;
  /** "" means uncategorized. */
  categoryId: string;
  tags: string[];
  /**
   * Settings keyed by variable name. May contain names that are not (currently)
   * in the template, so metadata survives while the user edits a placeholder;
   * only names detected in the template are ever submitted.
   */
  variableDefs: Record<string, VariableDraft>;
}

export function emptyPromptForm(): PromptFormState {
  return { title: "", description: "", template: "", categoryId: "", tags: [], variableDefs: {} };
}

export function formFromPrompt(prompt: PromptDetail): PromptFormState {
  const variableDefs: Record<string, VariableDraft> = {};
  for (const variable of prompt.currentVersion?.variables ?? []) {
    variableDefs[variable.name] = {
      description: variable.description ?? "",
      defaultValue: variable.defaultValue ?? "",
      required: variable.required
    };
  }

  return {
    title: prompt.title,
    description: prompt.description ?? "",
    template: prompt.currentVersion?.template ?? "",
    categoryId: prompt.categoryId ?? "",
    tags: [...prompt.tags],
    variableDefs
  };
}

/**
 * Builds the request body for POST/PATCH /prompts. Empty optional text becomes
 * null (the API accepts null to clear a value) and variables are limited to the
 * placeholders detected in the template, as the backend requires.
 */
export function buildPromptPayload(
  form: PromptFormState,
  variableNames: readonly string[]
): PromptInput {
  const description = form.description.trim();

  return {
    title: form.title.trim(),
    description: description === "" ? null : description,
    template: form.template,
    categoryId: form.categoryId === "" ? null : form.categoryId,
    tags: [...form.tags],
    variables: variableNames.map((name) => {
      const draft = form.variableDefs[name] ?? DEFAULT_VARIABLE_DRAFT;
      const variableDescription = draft.description.trim();
      return {
        name,
        description: variableDescription === "" ? null : variableDescription,
        defaultValue: draft.defaultValue === "" ? null : draft.defaultValue,
        required: draft.required
      };
    })
  };
}

export type PromptFormField = "title" | "description" | "template" | "tags" | "variables";

export function validatePromptForm(
  form: PromptFormState,
  detected: { variables: readonly string[]; malformed: readonly string[] }
): FieldErrors<PromptFormField> {
  const errors: FieldErrors<PromptFormField> = {};

  const title = form.title.trim();
  if (title === "") errors.title = "Give your prompt a title.";
  else if (title.length > TITLE_MAX) errors.title = `Use at most ${TITLE_MAX} characters.`;

  if (form.description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Use at most ${DESCRIPTION_MAX} characters.`;
  }

  if (form.template.trim() === "") {
    errors.template = "Write the prompt template.";
  } else if (form.template.length > TEMPLATE_MAX) {
    errors.template = `The template can be at most ${TEMPLATE_MAX.toLocaleString("en-US")} characters.`;
  } else if (detected.malformed.length > 0) {
    const examples = detected.malformed.slice(0, 3).join(", ");
    errors.template = `Fix the malformed placeholder(s): ${examples}. Variable names start with a letter or underscore and use letters, digits and underscores (max 50).`;
  }

  if (form.tags.length > MAX_TAGS || form.tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
    errors.tags = `Use at most ${MAX_TAGS} tags of up to ${MAX_TAG_LENGTH} characters.`;
  }

  for (const name of detected.variables) {
    const draft = form.variableDefs[name] ?? DEFAULT_VARIABLE_DRAFT;
    if (draft.description.trim().length > VARIABLE_DESCRIPTION_MAX) {
      errors.variables = `The description of “${name}” can be at most ${VARIABLE_DESCRIPTION_MAX} characters.`;
      break;
    }
    if (draft.defaultValue.length > VARIABLE_DEFAULT_MAX) {
      errors.variables = `The default value of “${name}” is too long.`;
      break;
    }
  }

  return errors;
}
