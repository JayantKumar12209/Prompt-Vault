import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/instance";
import type { Collection } from "../api/types";
import { Button, IconButton } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Dialog";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { Icon } from "../components/ui/Icon";
import { PageHeader } from "../components/ui/PageHeader";
import { useToast } from "../components/ui/Toast";
import { CollectionFormDialog } from "../features/collections/CollectionFormDialog";
import { queryKeys, useCollections } from "../features/queries";
import { formatDate } from "../lib/format";
import { getErrorMessage } from "../lib/errors";
import { usePageTitle } from "../lib/hooks";

export function CollectionsPage() {
  usePageTitle("Collections");
  const collections = useCollections();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<{ collection: Collection | null } | null>(null);
  const [deleting, setDeleting] = useState<Collection | null>(null);

  const deleteMutation = useMutation({ mutationFn: (id: string) => api.collections.remove(id) });

  const handleDelete = async (): Promise<void> => {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.collections });
      toast.success("Collection deleted.");
    } catch (error) {
      toast.error(getErrorMessage(error, "The collection could not be deleted."));
    } finally {
      setDeleting(null);
    }
  };

  const newButton = (
    <Button variant="primary" onClick={() => setForm({ collection: null })}>
      <Icon name="plus" className="h-4 w-4" /> New collection
    </Button>
  );

  return (
    <div>
      <PageHeader title="Collections" description="Curated sets of prompts for a project, workflow or team." actions={newButton} />

      {collections.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-32" />
          ))}
        </div>
      ) : collections.isError ? (
        <ErrorState error={collections.error} onRetry={() => void collections.refetch()} />
      ) : collections.data.length === 0 ? (
        <EmptyState icon="layers" title="No collections yet" description="Collections let you group prompts that belong together, across categories." action={newButton} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.data.map((collection) => (
            <li key={collection.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <h2 className="text-base font-semibold">
                <Link to={`/collections/${collection.id}`} className="break-words hover:text-brand">
                  {collection.name}
                </Link>
              </h2>
              <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-muted">{collection.description ?? "No description"}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-muted">Created {formatDate(collection.createdAt)}</span>
                <div className="-mr-2 flex">
                  <IconButton label={`Edit ${collection.name}`} onClick={() => setForm({ collection })}>
                    <Icon name="pencil" className="h-4 w-4" />
                  </IconButton>
                  <IconButton label={`Delete ${collection.name}`} onClick={() => setDeleting(collection)}>
                    <Icon name="trash" className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && <CollectionFormDialog collection={form.collection} onClose={() => setForm(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete this collection?"
          message={<>“{deleting.name}” will be deleted. The prompts inside it are not deleted.</>}
          confirmLabel="Delete collection"
          busy={deleteMutation.isPending}
          onConfirm={() => void handleDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
