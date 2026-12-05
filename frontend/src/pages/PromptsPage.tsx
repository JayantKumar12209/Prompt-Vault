import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, ButtonLink } from "../components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { Icon } from "../components/ui/Icon";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { PromptCard } from "../features/prompts/PromptCard";
import { useCategories, useKnownTags, usePromptList } from "../features/queries";
import { useDebouncedValue, usePageTitle } from "../lib/hooks";

const PAGE_SIZE = 12;

const selectClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm shadow-sm hover:border-muted/60 sm:w-48";

function FilterSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={selectClasses}>
        {children}
      </select>
    </label>
  );
}

/** Filters live in the URL (?q=&category=&tag=&page=) so views are shareable and survive refresh. */
export function PromptsPage() {
  usePageTitle("Prompts");
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const categoryId = params.get("category") ?? "";
  const tag = params.get("tag") ?? "";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);

  const setFilters = useCallback(
    (patch: Record<string, string>, replace = true): void => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(patch)) {
            if (value === "") next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace }
      );
    },
    [setParams]
  );

  // Debounce typing so we don't send a request per keystroke.
  const [searchText, setSearchText] = useState(q);
  const debouncedSearch = useDebouncedValue(searchText.trim(), 300);
  useEffect(() => {
    if (debouncedSearch !== q) setFilters({ q: debouncedSearch, page: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the debounced text
  }, [debouncedSearch]);
  useEffect(() => {
    setSearchText((current) => (current.trim() === q ? current : q));
  }, [q]);

  const categories = useCategories();
  const knownTags = useKnownTags();
  const tagOptions = useMemo(() => (tag !== "" && !knownTags.includes(tag) ? [tag, ...knownTags] : knownTags), [knownTags, tag]);

  const list = usePromptList({
    search: q || undefined,
    categoryId: categoryId || undefined,
    tag: tag || undefined,
    page,
    limit: PAGE_SIZE
  });

  // After deleting the last item of a page, step back to a page that exists.
  const totalPages = list.data?.pagination.totalPages ?? 0;
  useEffect(() => {
    const lastPage = Math.max(totalPages, 1);
    if (list.data && !list.isPlaceholderData && page > lastPage) {
      setFilters({ page: lastPage > 1 ? String(lastPage) : "" });
    }
  }, [list.data, list.isPlaceholderData, page, totalPages, setFilters]);

  const hasFilters = q !== "" || categoryId !== "" || tag !== "";
  const clearFilters = (): void => {
    setSearchText("");
    setFilters({ q: "", category: "", tag: "", page: "" });
  };

  return (
    <div>
      <PageHeader
        title="Prompts"
        description={list.data ? `${list.data.pagination.total} prompt${list.data.pagination.total === 1 ? "" : "s"}${hasFilters ? " match your filters" : " in your vault"}` : undefined}
        actions={
          <ButtonLink to="/prompts/new" variant="primary">
            <Icon name="plus" className="h-4 w-4" /> New prompt
          </ButtonLink>
        }
      />

      <div role="search" className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 sm:min-w-64">
          <label htmlFor="prompt-search" className="sr-only">
            Search prompts by title or description
          </label>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="prompt-search"
            type="search"
            value={searchText}
            maxLength={100}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search by title or description"
            className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm shadow-sm hover:border-muted/60"
          />
        </div>
        <FilterSelect label="Filter by category" value={categoryId} onChange={(value) => setFilters({ category: value, page: "" })}>
          <option value="">All categories</option>
          {(categories.data ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by tag" value={tag} onChange={(value) => setFilters({ tag: value, page: "" })}>
          <option value="">All tags</option>
          {tagOptions.map((option) => (
            <option key={option} value={option}>
              #{option}
            </option>
          ))}
        </FilterSelect>
        {hasFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {list.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <Skeleton key={key} className="h-44" />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} title="We couldn’t load your prompts" />
      ) : list.data.prompts.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon="search"
            title="No prompts match your filters"
            description="Try a different search term, or clear the filters to see everything."
            action={<Button onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <EmptyState
            title="No prompts yet"
            description="Save your first reusable prompt so you never have to rewrite it."
            action={
              <ButtonLink to="/prompts/new" variant="primary">
                <Icon name="plus" className="h-4 w-4" /> Create a prompt
              </ButtonLink>
            }
          />
        )
      ) : (
        <div className={list.isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.data.prompts.map((prompt) => (
              <PromptCard key={prompt.id} prompt={prompt} onTagClick={(value) => setFilters({ tag: value, page: "" })} />
            ))}
          </div>
          <div className="mt-8">
            <Pagination
              page={list.data.pagination.page}
              totalPages={list.data.pagination.totalPages}
              onPageChange={(next) => {
                setFilters({ page: next > 1 ? String(next) : "" }, false);
                window.scrollTo({ top: 0 });
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
