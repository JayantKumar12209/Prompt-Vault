import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { getErrorMessage } from "../../lib/errors";
import { Button } from "./Button";
import { Icon, type IconName } from "./Icon";
import { Spinner } from "./Spinner";

export { Spinner };

export function Skeleton({ className }: { className?: string | undefined }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-lg bg-surface-2", className)} />;
}

type AlertVariant = "error" | "success" | "info";

const ALERT_STYLES: Record<AlertVariant, string> = {
  error: "border-danger/30 bg-danger-soft text-danger",
  success: "border-success/30 bg-success-soft text-success",
  info: "border-line bg-surface-2 text-fg"
};

export function Alert({
  variant = "info",
  children,
  className
}: {
  variant?: AlertVariant | undefined;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm", ALERT_STYLES[variant], className)}
    >
      <Icon name={variant === "success" ? "check" : "alert"} className="mt-0.5 h-4 w-4" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

type BadgeTone = "neutral" | "brand";

export function Badge({
  children,
  tone = "neutral",
  className
}: {
  children: ReactNode;
  tone?: BadgeTone | undefined;
  className?: string | undefined;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 truncate rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "brand" ? "bg-brand-soft text-brand" : "bg-surface-2 text-muted",
        className
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon = "file",
  title,
  description,
  action
}: {
  icon?: IconName | undefined;
  title: string;
  description?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
  title = "We couldn’t load this"
}: {
  error: unknown;
  onRetry?: (() => void) | undefined;
  title?: string | undefined;
}) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-danger/30 bg-danger-soft px-6 py-12 text-center">
      <Icon name="alert" className="mb-3 h-8 w-8 text-danger" />
      <h2 className="text-base font-semibold text-danger">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-fg">{getErrorMessage(error)}</p>
      {onRetry && (
        <Button className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function FullPageSpinner({ label = "Loading…" }: { label?: string | undefined }) {
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-muted" role="status">
      <Spinner className="h-6 w-6" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
