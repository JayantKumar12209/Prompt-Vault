import { Link, useParams } from "react-router-dom";
import { ErrorState, Skeleton } from "../components/ui/Feedback";
import { Icon } from "../components/ui/Icon";
import { PageHeader } from "../components/ui/PageHeader";
import { PromptForm } from "../features/prompts/PromptForm";
import { usePrompt } from "../features/queries";
import { usePageTitle } from "../lib/hooks";
import { emptyPromptForm, formFromPrompt } from "../lib/promptForm";

function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
      <Icon name="arrowLeft" className="h-4 w-4" /> {label}
    </Link>
  );
}

function CreateView() {
  usePageTitle("New prompt");
  return (
    <div>
      <BackLink to="/prompts" label="Prompts" />
      <PageHeader title="New prompt" description="Write a reusable template. Use {{variable}} placeholders for the parts that change." />
      <PromptForm mode="create" initial={emptyPromptForm()} />
    </div>
  );
}

function EditView({ id }: { id: string }) {
  usePageTitle("Edit prompt");
  const query = usePrompt(id);

  return (
    <div>
      <BackLink to={`/prompts/${id}`} label="Back to prompt" />
      <PageHeader title="Edit prompt" />
      {query.isPending ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-40" />
          <Skeleton className="h-72" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="We couldn’t load this prompt" />
      ) : (
        // Keyed by id only: a background refetch must never reset what you're typing.
        <PromptForm key={query.data.id} mode="edit" promptId={query.data.id} initial={formFromPrompt(query.data)} />
      )}
    </div>
  );
}

/** /prompts/new -> create, /prompts/:id/edit -> edit. */
export function PromptEditorPage() {
  const { id } = useParams();
  return id === undefined ? <CreateView /> : <EditView id={id} />;
}
