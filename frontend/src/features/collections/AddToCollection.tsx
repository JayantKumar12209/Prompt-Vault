import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/instance";
import { Button } from "../../components/ui/Button";
import { useToast } from "../../components/ui/Toast";
import { getErrorMessage, isApiErrorWithStatus } from "../../lib/errors";
import { queryKeys, useCollections } from "../queries";

/**
 * Adds a prompt to a collection. The API cannot tell us which collections already
 * contain a prompt, so a duplicate is detected by the server (409) and reported.
 */
export function AddToCollection({ promptId }: { promptId: string }) {
  const collections = useCollections();
  const [selected, setSelected] = useState("");
  const queryClient = useQueryClient();
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: (collectionId: string) => api.collections.addPrompt(collectionId, promptId)
  });

  if (collections.isPending) return <p className="text-sm text-muted">Loading collections…</p>;
  if (collections.isError) return <p className="text-sm text-danger">Collections could not be loaded.</p>;
  if (collections.data.length === 0) {
    return (
      <p className="text-sm text-muted">
        You have no collections yet. <Link to="/collections" className="text-brand hover:underline">Create one</Link> to group related prompts.
      </p>
    );
  }

  const handleAdd = async (): Promise<void> => {
    const target = collections.data.find((collection) => collection.id === selected);
    if (!target) return;
    try {
      await mutation.mutateAsync(target.id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.collections });
      toast.success(`Added to “${target.name}”.`);
      setSelected("");
    } catch (error) {
      if (isApiErrorWithStatus(error, 409)) toast.info(`This prompt is already in “${target.name}”.`);
      else toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <label className="flex-1">
        <span className="sr-only">Choose a collection</span>
        <select
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
          className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm shadow-sm"
        >
          <option value="">Choose a collection…</option>
          {collections.data.map((collection) => (
            <option key={collection.id} value={collection.id}>
              {collection.name}
            </option>
          ))}
        </select>
      </label>
      <Button disabled={selected === ""} loading={mutation.isPending} onClick={() => void handleAdd()}>
        Add to collection
      </Button>
    </div>
  );
}
