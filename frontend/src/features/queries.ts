import { keepPreviousData, useQuery, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { api } from "../api/instance";
import type { PromptListParams } from "../api/types";

/**
 * Cache keys. Prefix-based invalidation keeps related screens consistent:
 * invalidating ["prompts"] refreshes every prompt list and detail view.
 */
export const queryKeys = {
  me: ["auth", "me"] as const,
  prompts: ["prompts"] as const,
  promptList: (params: PromptListParams) => ["prompts", "list", params] as const,
  prompt: (id: string) => ["prompts", "detail", id] as const,
  categories: ["categories"] as const,
  favorites: ["favorites"] as const,
  collections: ["collections"] as const,
  collectionPrompts: (id: string) => ["collections", "prompts", id] as const
};

/** Prompt content shows up in lists, favorites and collection memberships. */
export function invalidatePromptData(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.prompts }),
    queryClient.invalidateQueries({ queryKey: queryKeys.favorites }),
    queryClient.invalidateQueries({ queryKey: queryKeys.collections })
  ]);
}

export function usePromptList(params: PromptListParams) {
  return useQuery({
    queryKey: queryKeys.promptList(params),
    queryFn: () => api.prompts.list(params),
    placeholderData: keepPreviousData
  });
}

export function usePrompt(id: string) {
  return useQuery({
    queryKey: queryKeys.prompt(id),
    queryFn: async () => (await api.prompts.get(id)).prompt,
    retry: false
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => (await api.categories.list()).categories
  });
}

export function useFavorites() {
  return useQuery({
    queryKey: queryKeys.favorites,
    queryFn: async () => (await api.favorites.list()).favorites
  });
}

/** The API has no "is favorite" flag on prompts, so we derive a set from /favorites. */
export function useFavoriteIds(): { ids: ReadonlySet<string>; isLoading: boolean } {
  const query = useFavorites();
  const ids = useMemo(() => new Set((query.data ?? []).map((favorite) => favorite.promptId)), [query.data]);
  return { ids, isLoading: query.isPending };
}

export function useCollections() {
  return useQuery({
    queryKey: queryKeys.collections,
    queryFn: async () => (await api.collections.list()).collections
  });
}

export function useCollectionPrompts(collectionId: string) {
  return useQuery({
    queryKey: queryKeys.collectionPrompts(collectionId),
    queryFn: async () => (await api.collections.listPrompts(collectionId)).collectionPrompts,
    retry: false
  });
}

/**
 * The API has no tags endpoint, so known tags are derived from the most recent
 * 100 prompts (the maximum page size). Tags that exist only on older prompts can
 * still be filtered by clicking them on a prompt card.
 */
export function useKnownTags(): string[] {
  const query = usePromptList({ limit: 100 });
  return useMemo(() => {
    const tags = new Set<string>();
    for (const prompt of query.data?.prompts ?? []) {
      for (const tag of prompt.tags) tags.add(tag);
    }
    return [...tags].sort((a, b) => a.localeCompare(b));
  }, [query.data]);
}
