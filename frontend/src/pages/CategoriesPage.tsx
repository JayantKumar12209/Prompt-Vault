import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/instance";
import type { Category } from "../api/types";
import { Button, IconButton } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Dialog";
import { TextField } from "../components/ui/Fields";
import { Alert, EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { Icon } from "../components/ui/Icon";
import { PageHeader } from "../components/ui/PageHeader";
import { useToast } from "../components/ui/Toast";
import { invalidatePromptData, queryKeys, useCategories } from "../features/queries";
import { getErrorMessage } from "../lib/errors";
import { usePageTitle } from "../lib/hooks";
import { CATEGORY_NAME_MAX, validateCategoryName } from "../lib/validation";

export function CategoriesPage() {
  usePageTitle("Categories");
  const categories = useCategories();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [newName, setNewName] = useState("");
  const [newError, setNewError] = useState<string | undefined>();
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [editError, setEditError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState<Category | null>(null);

  const createMutation = useMutation({ mutationFn: (name: string) => api.categories.create(name) });
  const renameMutation = useMutation({ mutationFn: (input: { id: string; name: string }) => api.categories.rename(input.id, input.name) });
  const deleteMutation = useMutation({ mutationFn: (id: string) => api.categories.remove(id) });

  // Category names are shown on prompt cards, so refresh prompts as well.
  const refresh = (): Promise<unknown> =>
    Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.categories }), invalidatePromptData(queryClient)]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const problem = validateCategoryName(newName);
    setNewError(problem);
    if (problem) return;
    try {
      await createMutation.mutateAsync(newName.trim());
      await refresh();
      setNewName("");
      toast.success("Category created.");
    } catch (error) {
      setNewError(getErrorMessage(error));
    }
  };

  const handleRename = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!editing) return;
    const problem = validateCategoryName(editing.name);
    setEditError(problem);
    if (problem) return;
    try {
      await renameMutation.mutateAsync({ id: editing.id, name: editing.name.trim() });
      await refresh();
      setEditing(null);
      toast.success("Category renamed.");
    } catch (error) {
      setEditError(getErrorMessage(error));
    }
  };

  const handleDelete = async (): Promise<void> => {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      await refresh();
      toast.success("Category deleted.");
    } catch (error) {
      toast.error(getErrorMessage(error, "The category could not be deleted."));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Categories" description="Group your prompts by purpose. Each prompt can belong to one category." />

      <form onSubmit={(event) => void handleCreate(event)} noValidate className="mb-6 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-start">
        <div className="flex-1">
          <TextField
            label="New category"
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            error={newError}
            maxLength={CATEGORY_NAME_MAX + 20}
            placeholder="e.g. Writing"
          />
        </div>
        <Button type="submit" variant="primary" className="sm:mt-[1.625rem]" loading={createMutation.isPending}>
          <Icon name="plus" className="h-4 w-4" /> Add category
        </Button>
      </form>

      {categories.isPending ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-14" />
          ))}
        </div>
      ) : categories.isError ? (
        <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
      ) : categories.data.length === 0 ? (
        <EmptyState icon="tag" title="No categories yet" description="Create your first category above to start organizing prompts." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {categories.data.map((category) => (
            <li key={category.id} className="px-5 py-3">
              {editing?.id === category.id ? (
                <form onSubmit={(event) => void handleRename(event)} noValidate className="space-y-2">
                  {editError && <Alert variant="error">{editError}</Alert>}
                  <div className="flex gap-2">
                    <input
                      aria-label={`New name for ${category.name}`}
                      value={editing.name}
                      onChange={(event) => setEditing({ id: editing.id, name: event.target.value })}
                      maxLength={CATEGORY_NAME_MAX + 20}
                      autoFocus
                      className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm"
                    />
                    <Button type="submit" variant="primary" loading={renameMutation.isPending}>
                      Save
                    </Button>
                    <Button
                      onClick={() => {
                        setEditing(null);
                        setEditError(undefined);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <Link to={`/prompts?category=${encodeURIComponent(category.id)}`} className="min-w-0 truncate font-medium hover:text-brand" title="View prompts in this category">
                    {category.name}
                  </Link>
                  <div className="flex shrink-0 items-center">
                    <IconButton
                      label={`Rename ${category.name}`}
                      onClick={() => {
                        setEditing({ id: category.id, name: category.name });
                        setEditError(undefined);
                      }}
                    >
                      <Icon name="pencil" className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Delete ${category.name}`} onClick={() => setDeleting(category)}>
                      <Icon name="trash" className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this category?"
          message={<>“{deleting.name}” will be deleted. Prompts in it are kept and become uncategorized.</>}
          confirmLabel="Delete category"
          busy={deleteMutation.isPending}
          onConfirm={() => void handleDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
