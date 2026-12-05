import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes
} from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./Icon";

const controlClasses = (hasError: boolean): string =>
  cn(
    "block w-full rounded-lg border bg-surface px-3 py-2 text-sm text-fg shadow-sm transition-colors placeholder:text-muted/70 disabled:cursor-not-allowed disabled:opacity-60",
    hasError ? "border-danger" : "border-line hover:border-muted/60"
  );

function describedBy(id: string, error: string | undefined, hint: string | undefined): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

interface FrameProps {
  id: string;
  label: string;
  error: string | undefined;
  hint: string | undefined;
  optional: boolean | undefined;
  children: ReactNode;
}

function FieldFrame({ id, label, error, hint, optional, children }: FrameProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm font-medium">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-muted">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

interface FieldExtras {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  optional?: boolean | undefined;
}

export type TextFieldProps = FieldExtras & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;

export function TextField({ label, error, hint, optional, className, ...rest }: TextFieldProps) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint} optional={optional}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(controlClasses(Boolean(error)), className)}
        {...rest}
      />
    </FieldFrame>
  );
}

export function PasswordField({ label, error, hint, optional, className, ...rest }: Omit<TextFieldProps, "type">) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint} optional={optional}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(controlClasses(Boolean(error)), "pr-11", className)}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted hover:text-fg"
        >
          <Icon name={visible ? "eyeOff" : "eye"} className="h-4 w-4" />
        </button>
      </div>
    </FieldFrame>
  );
}

export type TextAreaFieldProps = FieldExtras & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">;

export function TextAreaField({ label, error, hint, optional, className, ...rest }: TextAreaFieldProps) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint} optional={optional}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(controlClasses(Boolean(error)), className)}
        {...rest}
      />
    </FieldFrame>
  );
}

export type SelectFieldProps = FieldExtras & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id">;

export function SelectField({ label, error, hint, optional, className, children, ...rest }: SelectFieldProps) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint} optional={optional}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(controlClasses(Boolean(error)), className)}
        {...rest}
      >
        {children}
      </select>
    </FieldFrame>
  );
}
