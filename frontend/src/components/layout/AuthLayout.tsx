import type { ReactNode } from "react";
import { Logo } from "../ui/Logo";
import { Icon, type IconName } from "../ui/Icon";

const POINTS: Array<{ icon: IconName; text: string }> = [
  { icon: "file", text: "Keep every reusable prompt in one searchable place" },
  { icon: "layers", text: "Every content change is saved as a new version" },
  { icon: "tag", text: "Detect {{variables}} and fill them in before you copy" }
];

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-brand-soft p-12 lg:flex">
        <div className="flex items-center gap-2.5 text-lg font-semibold">
          <Logo className="h-9 w-9" /> PromptVault
        </div>
        <div>
          <h2 className="max-w-md text-3xl font-semibold tracking-tight">Stop losing your best prompts across chats and docs.</h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map((point) => (
              <li key={point.text} className="flex items-center gap-3 text-sm">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-brand">
                  <Icon name={point.icon} className="h-4 w-4" />
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted">Your prompts are private to your account.</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 text-lg font-semibold lg:hidden">
            <Logo /> PromptVault
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
