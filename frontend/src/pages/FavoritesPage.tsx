import { ButtonLink } from "../components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { PageHeader } from "../components/ui/PageHeader";
import { PromptCard } from "../features/prompts/PromptCard";
import { useFavorites } from "../features/queries";
import { usePageTitle } from "../lib/hooks";

export function FavoritesPage() {
  usePageTitle("Favorites");
  const favorites = useFavorites();

  return (
    <div>
      <PageHeader title="Favorites" description="Prompts you’ve starred for quick access." />
      {favorites.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-40" />
          ))}
        </div>
      ) : favorites.isError ? (
        <ErrorState error={favorites.error} onRetry={() => void favorites.refetch()} />
      ) : favorites.data.length === 0 ? (
        <EmptyState
          icon="star"
          title="No favorites yet"
          description="Tap the star on any prompt to keep it handy here."
          action={<ButtonLink to="/prompts">Browse prompts</ButtonLink>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {favorites.data.map((favorite) => (
            <PromptCard key={favorite.promptId} prompt={favorite.prompt} />
          ))}
        </div>
      )}
    </div>
  );
}
