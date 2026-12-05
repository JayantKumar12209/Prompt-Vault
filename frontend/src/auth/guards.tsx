import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { FullPageSpinner } from "../components/ui/Feedback";
import { Icon } from "../components/ui/Icon";
import { useAuth } from "./AuthContext";
import { getRedirectTarget } from "./redirect";

/** Wraps every page that needs a signed-in user. */
export function RequireAuth() {
  const { status, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageSpinner label="Checking your session…" />;

  if (status === "error") {
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <Icon name="alert" className="h-8 w-8 text-danger" />
        <h1 className="text-lg font-semibold">We couldn’t reach PromptVault</h1>
        <p className="max-w-sm text-sm text-muted">
          The server didn’t respond. Check your connection and try again.
        </p>
        <Button variant="primary" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}

/** Login/register are not useful when already signed in. */
export function PublicOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "loading") return <FullPageSpinner />;
  if (status === "authenticated") return <Navigate to={getRedirectTarget(location.state)} replace />;
  return <Outlet />;
}
