import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../../api/instance";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Feedback";
import { Icon } from "../../components/ui/Icon";
import { useToast } from "../../components/ui/Toast";
import { getErrorMessage, isApiErrorWithStatus } from "../../lib/errors";
import { useDebouncedValue } from "../../lib/hooks";
import { queryKeys, usePromptList } from "../queries";

/** Search your prompts (server-side) and add them to a collection. */
export function AddPromptsPicker({ collectionId, memberIds }: { collectionId: string; memberIds: ReadonlySet<string> }) {
  const [text, setText] = useState("");
  const search = useDebouncedValue(text.trim(), 300);
  const results = usePromptList({ search: search || undefined, limit: 8 });
  const queryClient = useQueryClient();
  const toast = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (promptId: string) => api.collections.addPrompt(collectionId, promptId)
  });

  const handleAdd = async (promptId: string, title: string): Promise<void> => {
    setPendingId(promptId);
    try {
      await mutation.mutateAsync(promptId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.collectionPrompts(collectionId) });
      toast.success(`Added “${title}”.`);
    } catch (error) {
      if (isApiErrorWithStatus(error, 409)) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.collectionPrompts(collectionId) });
        toast.info("That prompt is already in this collection.");
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setPendingId(null);
    }
  };

  const candidates = (results.data?.prompts ?? []).filter((prompt) => !memberIds.has(prompt.id));

  return (
    <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="add-prompts-heading">
      <h2 id="add-prompts-heading" className="text-base font-semibold">
        Add prompts
      </h2>
      <div className="relative mt-3">
        <label htmlFor="picker-search" className="sr-only">
          Search your prompts
        </label>
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          id="picker-search"
          type="search"
          value={text}
          maxLength={100}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search your prompts"
          className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm shadow-sm"
        />
      </div>

      <div className="mt-3" aria-live="polite">
        {results.isPending ? (
          <Skeleton className="h-16" />
        ) : results.isError ? (
          <p className="text-sm text-danger">Prompts could not be loaded.</p>
        ) : candidates.length === 0 ? (
          <p className="py-3 text-sm text-muted">
            {search ? "No matching prompts outside this collection." : "All of your recent prompts are already in this collection."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {candidates.map((prompt) => (
              <li key={prompt.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate text-sm font-medium">{prompt.title}</span>
                <Button size="sm" loading={pendingId === prompt.id} disabled={pendingId !== null} onClick={() => void handleAdd(prompt.id, prompt.title)}>
                  <Icon name="plus" className="h-4 w-4" /> Add
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
