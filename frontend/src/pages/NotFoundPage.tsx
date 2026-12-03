import { ButtonLink } from "../components/ui/Button";
import { usePageTitle } from "../lib/hooks";

export function NotFoundPage({ standalone = false }: { standalone?: boolean | undefined }) {
  usePageTitle("Page not found");
  return (
    <div className={standalone ? "flex min-h-screen flex-col items-center justify-center px-6 text-center" : "py-20 text-center"}>
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-sm text-muted">The page you’re looking for doesn’t exist or has moved.</p>
      <ButtonLink to="/" variant="primary" className="mt-6">
        Back to dashboard
      </ButtonLink>
    </div>
  );
}
