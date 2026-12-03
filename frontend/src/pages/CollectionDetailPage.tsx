import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/instance";
import { Button, ButtonLink } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Dialog";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { Icon } from "../components/ui/Icon";
import { useToast } from "../components/ui/Toast";
import { AddPromptsPicker } from "../features/collections/AddPromptsPicker";
import { CollectionFormDialog } from "../features/collections/CollectionFormDialog";
import { PromptCard } from "../features/prompts/PromptCard";
import { queryKeys, useCollectionPrompts, useCollections } from "../features/queries";
import { getErrorMessage } from "../lib/errors";
import { usePageTitle } from "../lib/hooks";

export function CollectionDetailPage() {
  const { id } = useParams();
  const collectionId = id ?? "";
  const collections = useCollections();
  const members = useCollectionPrompts(collectionId);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // The API has no "get one collection" endpoint, so it is found in the list.
  const collection = collections.data?.find((item) => item.id === collectionId);
  usePageTitle(collection?.name ?? "Collection");

  const memberIds = useMemo(() => new Set((members.data ?? []).map((item) => item.promptId)), [members.data]);

  const deleteMutation = useMutation({ mutationFn: () => api.collections.remove(collectionId) });
  const removeMutation = useMutation({ mutationFn: (promptId: string) => api.collections.removePrompt(collectionId, promptId) });

  const handleRemove = async (promptId: string, title: string): Promise<void> => {
    setRemovingId(promptId);
    try {
      await removeMutation.mutateAsync(promptId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.collectionPrompts(collectionId) });
      toast.success(`Removed “${title}” from this collection.`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setRemovingId(null);
    }
  };

  const handleDelete = async (): Promise<void> => {
    try {
      await deleteMutation.mutateAsync();
      navigate("/collections", { replace: true });
      toast.success("Collection deleted.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.collections });
    } catch (error) {
      setConfirmingDelete(false);
      toast.error(getErrorMessage(error, "The collection could not be deleted."));
    }
  };

  const back = (
    <ButtonLink to="/collections" variant="ghost" size="sm" className="mb-4 -ml-3">
      <Icon name="arrowLeft" className="h-4 w-4" /> Collections
    </ButtonLink>
  );

  if (collections.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (collections.isError) {
    return (
      <div>
        {back}
        <ErrorState error={collections.error} onRetry={() => void collections.refetch()} />
      </div>
    );
  }
  if (!collection) {
    return (
      <div>
        {back}
        <EmptyState
          icon="layers"
          title="Collection not found"
          description="It may have been deleted."
          action={
            <Link to="/collections" className="text-sm font-medium text-brand hover:underline">
              View all collections
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      {back}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold tracking-tight">{collection.name}</h1>
          {collection.description && <p className="mt-1.5 max-w-3xl text-muted">{collection.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setEditing(true)}>
            <Icon name="pencil" className="h-4 w-4" /> Edit
          </Button>
          <Button size="sm" variant="ghost" className="text-danger hover:text-danger" onClick={() => setConfirmingDelete(true)}>
            <Icon name="trash" className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="members-heading">
          <h2 id="members-heading" className="mb-3 text-base font-semibold">
            Prompts in this collection{members.data ? ` (${members.data.length})` : ""}
          </h2>
          {members.isPending ? (
            <Skeleton className="h-40" />
          ) : members.isError ? (
            <ErrorState error={members.error} onRetry={() => void members.refetch()} />
          ) : members.data.length === 0 ? (
            <EmptyState title="This collection is empty" description="Search for prompts on the right and add them." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {members.data.map((item) => (
                <div key={item.promptId} className="flex flex-col gap-2">
                  <PromptCard prompt={item.prompt} />
                  <Button size="sm" variant="ghost" className="self-start" loading={removingId === item.promptId} disabled={removingId !== null} onClick={() => void handleRemove(item.promptId, item.prompt.title)}>
                    <Icon name="close" className="h-4 w-4" /> Remove from collection
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <AddPromptsPicker collectionId={collectionId} memberIds={memberIds} />
      </div>

      {editing && <CollectionFormDialog collection={collection} onClose={() => setEditing(false)} />}
      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this collection?"
          message={<>“{collection.name}” will be deleted. The prompts inside it are not deleted.</>}
          confirmLabel="Delete collection"
          busy={deleteMutation.isPending}
          onConfirm={() => void handleDelete()}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </div>
  );
}
