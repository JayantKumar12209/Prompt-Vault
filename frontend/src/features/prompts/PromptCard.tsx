import { Link } from "react-router-dom";
import type { PromptSummary } from "../../api/types";
import { Badge } from "../../components/ui/Feedback";
import { formatRelativeTime } from "../../lib/format";
import { CopyButton } from "./CopyButton";
import { FavoriteButton } from "./FavoriteButton";

export function PromptCard({
  prompt,
  onTagClick
}: {
  prompt: PromptSummary;
  onTagClick?: ((tag: string) => void) | undefined;
}) {
  const template = prompt.currentVersion?.template;
  const variableCount = prompt.currentVersion?.variables.length ?? 0;

  return (
    <article className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-base font-semibold leading-snug">
          <Link to={`/prompts/${prompt.id}`} className="break-words hover:text-brand">
            {prompt.title}
          </Link>
        </h3>
        <FavoriteButton promptId={prompt.id} className="-mr-2 -mt-1.5" />
      </div>

      {prompt.description && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{prompt.description}</p>}

      {(prompt.category || prompt.tags.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {prompt.category && <Badge tone="brand">{prompt.category.name}</Badge>}
          {prompt.tags.map((tag) =>
            onTagClick ? (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(tag)}
                title={`Filter by tag “${tag}”`}
                className="inline-flex max-w-full items-center truncate rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-muted hover:text-fg"
              >
                #{tag}
              </button>
            ) : (
              <Badge key={tag}>#{tag}</Badge>
            )
          )}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-muted">
        <span>
          Updated {formatRelativeTime(prompt.updatedAt)}
          {variableCount > 0 && ` · ${variableCount} variable${variableCount === 1 ? "" : "s"}`}
        </span>
        {template !== undefined && <CopyButton text={template} />}
      </div>
    </article>
  );
}
