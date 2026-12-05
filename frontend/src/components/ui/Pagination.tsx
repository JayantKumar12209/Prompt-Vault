import { cn } from "../../lib/cn";
import { getPageWindow } from "../../lib/pagination";
import { Icon } from "./Icon";

const itemClasses =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export function Pagination({
  page,
  totalPages,
  onPageChange
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      <button
        type="button"
        className={cn(itemClasses, "text-muted hover:bg-surface-2")}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <Icon name="chevronLeft" className="h-4 w-4" />
      </button>

      {getPageWindow(page, totalPages).map((item, index) =>
        item === "ellipsis" ? (
          <span key={`gap-${index}`} className="px-1 text-muted" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
            className={cn(itemClasses, item === page ? "bg-brand text-brand-fg" : "text-fg hover:bg-surface-2")}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        className={cn(itemClasses, "text-muted hover:bg-surface-2")}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        <Icon name="chevronRight" className="h-4 w-4" />
      </button>
    </nav>
  );
}
