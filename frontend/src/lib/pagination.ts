export type PageItem = number | "ellipsis";

/**
 * Page numbers to render: always the first and last page, the current page and
 * its neighbours, with "ellipsis" markers for gaps (a gap of exactly one page is
 * filled with that page instead).
 */
export function getPageWindow(current: number, total: number, siblings = 1): PageItem[] {
  if (total < 1) return [];

  const pages = new Set<number>([1, total]);
  for (let page = current - siblings; page <= current + siblings; page += 1) {
    if (page >= 1 && page <= total) pages.add(page);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const items: PageItem[] = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) {
      items.push(page - previous === 2 ? previous + 1 : "ellipsis");
    }
    items.push(page);
  });
  return items;
}
