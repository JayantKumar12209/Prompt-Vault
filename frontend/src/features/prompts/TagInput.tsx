import { useId, useState, type KeyboardEvent } from "react";
import { Icon } from "../../components/ui/Icon";
import { cn } from "../../lib/cn";
import { addTags, MAX_TAGS } from "../../lib/tags";

export function TagInput({
  tags,
  onChange,
  error
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  error?: string | undefined;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const commit = (raw: string): void => {
    if (raw.trim() === "") {
      setDraft("");
      return;
    }
    const result = addTags(tags, raw);
    onChange(result.tags);
    setLocalError(result.error);
    // Keep what was typed if it was rejected, so it can be fixed.
    setDraft(result.error ? raw : "");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit(draft);
    } else if (event.key === "Backspace" && draft === "" && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  const shownError = error ?? localError ?? undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between text-sm font-medium">
        <span>Tags</span>
        <span className="text-xs font-normal text-muted">
          {tags.length}/{MAX_TAGS}
        </span>
      </label>
      <div
        className={cn(
          "flex flex-wrap gap-1.5 rounded-lg border bg-surface p-2 shadow-sm focus-within:border-brand",
          shownError ? "border-danger" : "border-line"
        )}
      >
        {tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-0.5 pl-2.5 pr-1 text-xs font-medium text-brand">
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((existing) => existing !== tag))}
              aria-label={`Remove tag ${tag}`}
              className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-brand/20"
            >
              <Icon name="close" className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(event) => {
            if (event.target.value.includes(",")) commit(event.target.value);
            else setDraft(event.target.value);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => commit(draft)}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={`${id}-help`}
          placeholder={tags.length === 0 ? "Type a tag and press Enter" : ""}
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none"
        />
      </div>
      <p id={`${id}-help`} className={cn("text-xs", shownError ? "font-medium text-danger" : "text-muted")}>
        {shownError ?? "Press Enter or comma to add a tag."}
      </p>
    </div>
  );
}
