import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Button, ButtonLink } from "../components/ui/Button";
import { Alert, Badge, EmptyState, Skeleton } from "../components/ui/Feedback";
import { Icon, type IconName } from "../components/ui/Icon";
import { PageHeader } from "../components/ui/PageHeader";
import { useCategories, useCollections, useFavorites, usePromptList } from "../features/queries";
import { usePageTitle } from "../lib/hooks";
import { formatRelativeTime } from "../lib/format";

function StatCard({
  label,
  value,
  to,
  icon,
  loading,
  failed
}: {
  label: string;
  value: number | undefined;
  to: string;
  icon: IconName;
  loading: boolean;
  failed: boolean;
}) {
  return (
    <Link to={to} className="group rounded-2xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between text-muted">
        <span className="text-sm font-medium">{label}</span>
        <Icon name={icon} className="h-4 w-4 group-hover:text-brand" />
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight">
        {loading ? <Skeleton className="h-9 w-12" /> : failed || value === undefined ? "—" : value}
      </div>
    </Link>
  );
}

export function DashboardPage() {
  usePageTitle("Dashboard");
  const { user } = useAuth();
  // Stats come from existing endpoints: there is no dedicated dashboard endpoint.
  const recent = usePromptList({ limit: 5 });
  const favorites = useFavorites();
  const categories = useCategories();
  const collections = useCollections();

  const name = user?.displayName?.trim() || user?.email.split("@")[0] || "there";
  const anyFailed = recent.isError || favorites.isError || categories.isError || collections.isError;

  const retryAll = (): void => {
    for (const query of [recent, favorites, categories, collections]) {
      if (query.isError) void query.refetch();
    }
  };

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${name}`}
        description="Here’s a snapshot of your prompt library."
        actions={
          <ButtonLink to="/prompts/new" variant="primary">
            <Icon name="plus" className="h-4 w-4" /> Quick create
          </ButtonLink>
        }
      />

      {anyFailed && (
        <Alert variant="error" className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Some dashboard data could not be loaded.</span>
            <Button size="sm" onClick={retryAll}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total prompts" icon="file" to="/prompts" value={recent.data?.pagination.total} loading={recent.isPending} failed={recent.isError} />
        <StatCard label="Favorites" icon="star" to="/favorites" value={favorites.data?.length} loading={favorites.isPending} failed={favorites.isError} />
        <StatCard label="Categories" icon="tag" to="/categories" value={categories.data?.length} loading={categories.isPending} failed={categories.isError} />
        <StatCard label="Collections" icon="layers" to="/collections" value={collections.data?.length} loading={collections.isPending} failed={collections.isError} />
      </div>

      <section className="mt-8" aria-labelledby="recent-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-heading" className="text-lg font-semibold">
            Recently updated
          </h2>
          <Link to="/prompts" className="text-sm font-medium text-brand hover:underline">
            View all
          </Link>
        </div>

        {recent.isPending ? (
          <div className="space-y-3">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-16" />
            ))}
          </div>
        ) : recent.isError ? null : recent.data.prompts.length === 0 ? (
          <EmptyState
            title="Your vault is empty"
            description="Create your first prompt to start building a reusable library."
            action={
              <ButtonLink to="/prompts/new" variant="primary">
                <Icon name="plus" className="h-4 w-4" /> Create a prompt
              </ButtonLink>
            }
          />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {recent.data.prompts.map((prompt) => (
              <li key={prompt.id}>
                <Link to={`/prompts/${prompt.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-surface-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{prompt.title}</p>
                    {prompt.description && <p className="mt-0.5 truncate text-sm text-muted">{prompt.description}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-muted">
                    {prompt.category && <Badge tone="brand" className="hidden sm:inline-flex">{prompt.category.name}</Badge>}
                    <span>{formatRelativeTime(prompt.updatedAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
