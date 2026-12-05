import { useMutation, useQueryClient } from "@tanstack/react-query";
import { detectVariables } from "@prompt-vault/shared";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/instance";
import type { PromptInput } from "../../api/types";
import { Button, ButtonLink } from "../../components/ui/Button";
import { SelectField, TextAreaField, TextField } from "../../components/ui/Fields";
import { Alert, Badge } from "../../components/ui/Feedback";
import { useToast } from "../../components/ui/Toast";
import { getErrorMessage } from "../../lib/errors";
import {
  buildPromptPayload,
  DEFAULT_VARIABLE_DRAFT,
  DESCRIPTION_MAX,
  TEMPLATE_MAX,
  TITLE_MAX,
  validatePromptForm,
  type PromptFormField,
  type PromptFormState,
  type VariableDraft
} from "../../lib/promptForm";
import { hasErrors, type FieldErrors } from "../../lib/validation";
import { invalidatePromptData, useCategories } from "../queries";
import { TagInput } from "./TagInput";

interface PromptFormProps {
  mode: "create" | "edit";
  promptId?: string | undefined;
  initial: PromptFormState;
}

export function PromptForm({ mode, promptId, initial }: PromptFormProps) {
  const [form, setForm] = useState<PromptFormState>(initial);
  const [errors, setErrors] = useState<FieldErrors<PromptFormField>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const categories = useCategories();

  // Same detection logic the backend uses, so what you see is what gets validated.
  const detected = useMemo(() => detectVariables(form.template), [form.template]);

  const saveMutation = useMutation({
    mutationFn: (payload: PromptInput) =>
      mode === "edit" && promptId ? api.prompts.update(promptId, payload) : api.prompts.create(payload)
  });

  const patch = (changes: Partial<PromptFormState>): void => setForm((current) => ({ ...current, ...changes }));

  const patchVariable = (name: string, changes: Partial<VariableDraft>): void =>
    setForm((current) => ({
      ...current,
      variableDefs: {
        ...current.variableDefs,
        [name]: { ...(current.variableDefs[name] ?? DEFAULT_VARIABLE_DRAFT), ...changes }
      }
    }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setServerError(null);

    const found = validatePromptForm(form, detected);
    setErrors(found);
    if (hasErrors(found)) return;

    try {
      const { prompt } = await saveMutation.mutateAsync(buildPromptPayload(form, detected.variables));
      await invalidatePromptData(queryClient);
      toast.success(mode === "edit" ? "Prompt updated." : "Prompt created.");
      navigate(`/prompts/${prompt.id}`);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const cancelTarget = mode === "edit" && promptId ? `/prompts/${promptId}` : "/prompts";

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        {serverError && <Alert variant="error">{serverError}</Alert>}
        {hasErrors(errors) && !serverError && <Alert variant="error">Please fix the highlighted fields.</Alert>}

        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <TextField
            label="Title"
            value={form.title}
            onChange={(event) => patch({ title: event.target.value })}
            error={errors.title}
            maxLength={TITLE_MAX + 50}
            placeholder="e.g. Explain a concept simply"
            autoFocus={form.title === ""}
          />
          <TextAreaField
            label="Description"
            optional
            rows={2}
            value={form.description}
            onChange={(event) => patch({ description: event.target.value })}
            error={errors.description}
            hint={`${form.description.length}/${DESCRIPTION_MAX}`}
            placeholder="What is this prompt for?"
          />
        </section>

        <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
          <TextAreaField
            label="Prompt template"
            rows={12}
            value={form.template}
            onChange={(event) => patch({ template: event.target.value })}
            error={errors.template}
            className="font-mono leading-relaxed"
            spellCheck={false}
            placeholder={"Explain {{topic}} to a {{audience}} in simple terms."}
            hint={`Use {{name}} for variables. ${form.template.length.toLocaleString("en-US")}/${TEMPLATE_MAX.toLocaleString("en-US")} characters.`}
          />
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-live="polite">
            <span>Detected variables:</span>
            {detected.variables.length === 0 ? (
              <span>none yet</span>
            ) : (
              detected.variables.map((name) => (
                <Badge key={name} tone="brand">
                  {name}
                </Badge>
              ))
            )}
          </div>
        </section>

        {detected.variables.length > 0 && (
          <section className="space-y-4 rounded-2xl border border-line bg-surface p-5" aria-labelledby="variables-heading">
            <div>
              <h2 id="variables-heading" className="text-base font-semibold">
                Variables
              </h2>
              <p className="mt-1 text-sm text-muted">Describe each placeholder, mark whether it is required and set an optional default.</p>
            </div>
            {errors.variables && <Alert variant="error">{errors.variables}</Alert>}
            <ul className="space-y-4">
              {detected.variables.map((name) => {
                const draft = form.variableDefs[name] ?? DEFAULT_VARIABLE_DRAFT;
                return (
                  <li key={name} className="rounded-xl border border-line p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <code className="rounded bg-brand-soft px-2 py-0.5 text-sm text-brand">{`{{${name}}}`}</code>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={draft.required}
                          onChange={(event) => patchVariable(name, { required: event.target.checked })}
                          className="h-4 w-4 accent-[var(--brand)]"
                        />
                        Required
                      </label>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField
                        label="Description"
                        optional
                        value={draft.description}
                        onChange={(event) => patchVariable(name, { description: event.target.value })}
                      />
                      <TextField
                        label="Default value"
                        optional
                        value={draft.defaultValue}
                        onChange={(event) => patchVariable(name, { defaultValue: event.target.value })}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <SelectField
            label="Category"
            optional
            value={form.categoryId}
            onChange={(event) => patch({ categoryId: event.target.value })}
            hint={categories.isError ? "Categories could not be loaded." : undefined}
          >
            <option value="">No category</option>
            {(categories.data ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          <p className="-mt-2 text-xs text-muted">
            Need a new one? <Link to="/categories" className="text-brand hover:underline">Manage categories</Link>
          </p>
          <TagInput tags={form.tags} onChange={(tags) => patch({ tags })} error={errors.tags} />
        </section>

        {mode === "edit" && (
          <p className="rounded-xl bg-surface-2 px-4 py-3 text-xs text-muted">
            Changing the template or variable settings saves a new version. Title, description, category and tag changes do not.
          </p>
        )}

        <div className="flex gap-2">
          <Button type="submit" variant="primary" className="flex-1" loading={saveMutation.isPending}>
            {mode === "edit" ? "Save changes" : "Create prompt"}
          </Button>
          <ButtonLink to={cancelTarget}>Cancel</ButtonLink>
        </div>
      </aside>
    </form>
  );
}
