import { Fragment } from "react";
import { tokenizeTemplate } from "../../lib/variables";

/** Read-only template with {{variables}} highlighted (text is rendered as text, never as HTML). */
export function TemplateView({ template }: { template: string }) {
  return (
    <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface-2 p-4 font-mono text-sm leading-relaxed">
      {tokenizeTemplate(template).map((token, index) => {
        if (token.kind === "variable") {
          return (
            <mark key={index} className="rounded bg-brand-soft px-1 text-brand">
              {token.raw}
            </mark>
          );
        }
        if (token.kind === "malformed") {
          return (
            <span key={index} className="rounded bg-danger-soft px-1 text-danger">
              {token.raw}
            </span>
          );
        }
        return <Fragment key={index}>{token.raw}</Fragment>;
      })}
    </pre>
  );
}
