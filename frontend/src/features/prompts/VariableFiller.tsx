import { useState } from "react";
import type { PromptVariable } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Fields";
import { Icon } from "../../components/ui/Icon";
import { useToast } from "../../components/ui/Toast";
import { copyToClipboard } from "../../lib/clipboard";
import { renderTemplate } from "../../lib/variables";

/**
 * Client-side only: fills {{variables}} with the values typed here and copies the
 * result. Nothing is sent to the server. Initial values are the saved defaults.
 */
export function VariableFiller({ template, variables }: { template: string; variables: PromptVariable[] }) {
  const toast = useToast();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(variables.map((variable) => [variable.name, variable.defaultValue ?? ""]))
  );

  const handleCopy = async (): Promise<void> => {
    const missing = variables.filter((variable) => variable.required && (values[variable.name] ?? "").trim() === "");
    if (missing.length > 0) {
      toast.error(`Fill in the required variables first: ${missing.map((variable) => variable.name).join(", ")}.`);
      return;
    }
    const copied = await copyToClipboard(renderTemplate(template, values));
    if (copied) toast.success("Prompt copied with your values.");
    else toast.error("Could not copy automatically.");
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="text-base font-semibold">Fill in variables</h2>
      <p className="mt-1 text-sm text-muted">Fill in the values, then copy the finished prompt. This happens in your browser only.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {variables.map((variable) => (
          <TextField
            key={variable.id}
            label={variable.required ? `${variable.name} *` : variable.name}
            hint={variable.description ?? undefined}
            value={values[variable.name] ?? ""}
            onChange={(event) => setValues((current) => ({ ...current, [variable.name]: event.target.value }))}
          />
        ))}
      </div>
      <Button variant="primary" className="mt-5" onClick={() => void handleCopy()}>
        <Icon name="copy" className="h-4 w-4" /> Copy with values
      </Button>
    </div>
  );
}
