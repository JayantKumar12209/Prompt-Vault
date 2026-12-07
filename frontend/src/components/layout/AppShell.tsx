import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { cn } from "../../lib/cn";
import { getErrorMessage } from "../../lib/errors";
import { useTheme } from "../../theme/ThemeContext";
import { Button, ButtonLink, IconButton } from "../ui/Button";
import { Icon, type IconName } from "../ui/Icon";
import { Logo } from "../ui/Logo";
import { useToast } from "../ui/Toast";

const NAV: Array<{ to: string; label: string; icon: IconName; end: boolean }> = [
  { to: "/", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/prompts", label: "Prompts", icon: "file", end: false },
  { to: "/favorites", label: "Favorites", icon: "star", end: false },
  { to: "/categories", label: "Categories", icon: "tag", end: false },
  { to: "/collections", label: "Collections", icon: "layers", end: false },
  { to: "/settings", label: "Settings", icon: "settings", end: false }
];

export function AppShell() {
  const { user, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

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

  const name = user?.displayName?.trim() || user?.email || "Account";
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-[70] rounded-lg bg-brand px-3 py-2 text-sm text-brand-fg focus:not-sr-only focus:absolute focus:left-3 focus:top-3"
      >
        Skip to content
      </a>

      {navOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" aria-hidden="true" onClick={() => setNavOpen(false)} />
      )}

      <aside
        id="sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 flex-col border-r border-line bg-surface lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:flex",
          navOpen ? "flex" : "hidden"
        )}
      >
        <div className="flex h-14 items-center gap-2.5 px-5 text-base font-semibold">
          <Logo /> PromptVault
        </div>

        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-fg"
                )
              }
            >
              <Icon name={item.icon} className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand" aria-hidden="true">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{name}</p>
              {user?.displayName && <p className="truncate text-xs text-muted">{user.email}</p>}
            </div>
          </div>
          <Button variant="ghost" className="mt-1 w-full justify-start" loading={loggingOut} onClick={() => void handleLogout()}>
            <Icon name="logout" className="h-4 w-4" /> Log out
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
          <IconButton
            label={navOpen ? "Close navigation" : "Open navigation"}
            className="lg:hidden"
            aria-expanded={navOpen}
            aria-controls="sidebar"
            onClick={() => setNavOpen((open) => !open)}
          >
            <Icon name={navOpen ? "close" : "menu"} />
          </IconButton>
          <div className="flex-1" />
          <IconButton label={resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={toggle}>
            <Icon name={resolved === "dark" ? "sun" : "moon"} />
          </IconButton>
          <ButtonLink to="/prompts/new" variant="primary" size="sm">
            <Icon name="plus" className="h-4 w-4" /> New prompt
          </ButtonLink>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
