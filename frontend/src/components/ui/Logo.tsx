import { cn } from "../../lib/cn";

export function Logo({ className }: { className?: string | undefined }) {
  return (
    <span className={cn("inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-fg", className)}>
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 23V9h6.5a4.5 4.5 0 0 1 0 9H10" />
      </svg>
    </span>
  );
}
