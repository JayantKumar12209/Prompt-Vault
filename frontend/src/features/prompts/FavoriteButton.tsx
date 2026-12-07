import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/instance";
import { Icon } from "../../components/ui/Icon";
import { useToast } from "../../components/ui/Toast";
import { cn } from "../../lib/cn";
import { getErrorMessage, isApiErrorWithStatus } from "../../lib/errors";
import { queryKeys, useFavoriteIds } from "../queries";

/** Star toggle backed by POST/DELETE /favorites/:promptId. */
export function FavoriteButton({ promptId, className }: { promptId: string; className?: string | undefined }) {
  const { ids } = useFavoriteIds();
  const queryClient = useQueryClient();
  const toast = useToast();
  const isFavorite = ids.has(promptId);

  const mutation = useMutation({
    mutationFn: async (makeFavorite: boolean) => {
      try {
        if (makeFavorite) await api.favorites.add(promptId);
        else await api.favorites.remove(promptId);
      } catch (error) {
        // Already in the desired state (e.g. changed in another tab): treat as success.
        const alreadyDone = makeFavorite ? isApiErrorWithStatus(error, 409) : isApiErrorWithStatus(error, 404);
        if (!alreadyDone) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.favorites }),
    onError: (error) => toast.error(getErrorMessage(error))
  });

  return (
    <button
      type="button"
      onClick={() => mutation.mutate(!isFavorite)}
      disabled={mutation.isPending}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-surface-2 disabled:opacity-60",
        isFavorite ? "text-amber-500" : "text-muted hover:text-fg",
        className
      )}
    >
      <Icon name="star" filled={isFavorite} />
    </button>
  );
}
