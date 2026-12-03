import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Button } from "../components/ui/Button";
import { Icon, type IconName } from "../components/ui/Icon";
import { PageHeader } from "../components/ui/PageHeader";
import { useToast } from "../components/ui/Toast";
import { cn } from "../lib/cn";
import { getErrorMessage } from "../lib/errors";
import { usePageTitle } from "../lib/hooks";
import { useTheme, type ThemePreference } from "../theme/ThemeContext";

const THEMES: Array<{ value: ThemePreference; label: string; icon: IconName }> = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "System", icon: "monitor" }
];

export function SettingsPage() {
  usePageTitle("Settings");
  const { user, logout } = useAuth();
  const { preference, setPreference } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async (): Promise<void> => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not log out. Please try again."));
      setLoggingOut(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />

      <div className="space-y-6">
        <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="account-heading">
          <h2 id="account-heading" className="text-base font-semibold">
            Account
          </h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Display name</dt>
              <dd className="mt-0.5 font-medium">{user?.displayName ?? "Not set"}</dd>
            </div>
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="mt-0.5 break-all font-medium">{user?.email}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted">Editing your profile, changing your password and deleting your account aren’t available yet.</p>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading" className="text-base font-semibold">
            Appearance
          </h2>
          <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Theme">
            {THEMES.map((theme) => (
              <button
                key={theme.value}
                type="button"
                aria-pressed={preference === theme.value}
                onClick={() => setPreference(theme.value)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-sm font-medium transition-colors",
                  preference === theme.value ? "border-brand bg-brand-soft text-brand" : "border-line hover:bg-surface-2"
                )}
              >
                <Icon name={theme.icon} />
                {theme.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Your choice is remembered on this device.</p>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="session-heading">
          <h2 id="session-heading" className="text-base font-semibold">
            Session
          </h2>
          <p className="mt-1 text-sm text-muted">Log out of PromptVault on this device.</p>
          <Button className="mt-4" loading={loggingOut} onClick={() => void handleLogout()}>
            <Icon name="logout" className="h-4 w-4" /> Log out
          </Button>
        </section>
      </div>
    </div>
  );
}
