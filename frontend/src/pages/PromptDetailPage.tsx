import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/instance";
import { Button, ButtonLink } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Dialog";
import { Badge, ErrorState, Skeleton } from "../components/ui/Feedback";
import { Icon } from "../components/ui/Icon";
import { useToast } from "../components/ui/Toast";
import { AddToCollection } from "../features/collections/AddToCollection";
import { CopyButton } from "../features/prompts/CopyButton";
import { FavoriteButton } from "../features/prompts/FavoriteButton";
import { TemplateView } from "../features/prompts/TemplateView";
import { VariableFiller } from "../features/prompts/VariableFiller";
import { queryKeys, usePrompt } from "../features/queries";
import { formatDate, formatRelativeTime } from "../lib/format";
import { getErrorMessage } from "../lib/errors";
import { usePageTitle } from "../lib/hooks";

export function PromptDetailPage() {
  const { id } = useParams();
  const promptId = id ?? "";
  const query = usePrompt(promptId);
  usePageTitle(query.data?.title ?? "Prompt");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const deleteMutation = useMutation({ mutationFn: () => api.prompts.remove(promptId) });

  const handleDelete = async (): Promise<void> => {
    try {
      await deleteMutation.mutateAsync();
      setConfirmingDelete(false);
      navigate("/prompts", { replace: true });
      toast.success("Prompt deleted.");
      // Refresh lists only; the deleted prompt's own detail query is left alone so it doesn't refetch a 404.
      void queryClient.invalidateQueries({ queryKey: ["prompts", "list"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites });
      void queryClient.invalidateQueries({ queryKey: queryKeys.collections });
    } catch (error) {
      setConfirmingDelete(false);
      toast.error(getErrorMessage(error, "The prompt could not be deleted."));
    }
  };

  if (query.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div>
        <ButtonLink to="/prompts" variant="ghost" size="sm" className="mb-4">
          <Icon name="arrowLeft" className="h-4 w-4" /> Prompts
        </ButtonLink>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="We couldn’t load this prompt" />
      </div>
    );
  }

  const prompt = query.data;
  const template = prompt.currentVersion?.template ?? "";
  const variables = prompt.currentVersion?.variables ?? [];
  const versions = [...prompt.versions].sort((a, b) => b.versionNumber - a.versionNumber);

  return (
    <div>
      <ButtonLink to="/prompts" variant="ghost" size="sm" className="mb-4 -ml-3">
        <Icon name="arrowLeft" className="h-4 w-4" /> Prompts
      </ButtonLink>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold tracking-tight">{prompt.title}</h1>
          {prompt.description && <p className="mt-1.5 max-w-3xl text-muted">{prompt.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {prompt.category && <Badge tone="brand">{prompt.category.name}</Badge>}
            {prompt.tags.map((tag) => (
              <Link
                key={tag}
                to={`/prompts?tag=${encodeURIComponent(tag)}`}
                className="inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-muted hover:text-fg"
              >
                #{tag}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FavoriteButton promptId={prompt.id} />
          <CopyButton text={template} label="Copy prompt" />
          <ButtonLink to={`/prompts/${prompt.id}/edit`} size="sm">
            <Icon name="pencil" className="h-4 w-4" /> Edit
          </ButtonLink>
          <Button size="sm" variant="ghost" className="text-danger hover:text-danger" onClick={() => setConfirmingDelete(true)}>
            <Icon name="trash" className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="template-heading">
            <h2 id="template-heading" className="mb-2 text-base font-semibold">
              Template
            </h2>
            <TemplateView template={template} />
          </section>

          {variables.length > 0 && <VariableFiller key={prompt.currentVersionId ?? "none"} template={template} variables={variables} />}
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="mb-3 text-base font-semibold">Collections</h2>
            <AddToCollection promptId={prompt.id} />
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="history-heading">
            <h2 id="history-heading" className="text-base font-semibold">
              Version history
            </h2>
            <p className="mt-1 text-xs text-muted">Each change to the template or variables creates a new version.</p>
            <ul className="mt-3 space-y-2">
              {versions.map((version) => (
                <li key={version.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">v{version.versionNumber}</span>
                    {version.id === prompt.currentVersionId && <Badge tone="brand">Current</Badge>}
                  </span>
                  <span className="text-xs text-muted" title={formatDate(version.createdAt)}>
                    {formatRelativeTime(version.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Older versions are tracked but can’t be viewed or restored yet.</p>
          </section>

          <p className="px-1 text-xs text-muted">
            Created {formatDate(prompt.createdAt)} · Updated {formatRelativeTime(prompt.updatedAt)}
          </p>
        </aside>
      </div>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this prompt?"
          message={
            <>
              “{prompt.title}” and all of its versions will be permanently deleted, and it will be removed from your favorites and collections. This can’t be undone.
            </>
          }
          confirmLabel="Delete prompt"
          busy={deleteMutation.isPending}
          onConfirm={() => void handleDelete()}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </div>
  );
}
