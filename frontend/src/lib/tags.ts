// Limits from the backend's prompt schema (tags: max 20, each 1-30 characters).
export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 30;

export interface AddTagsResult {
  tags: string[];
  error: string | null;
}

/**
 * Adds the tags in `raw` (comma- or newline-separated) to `existing`.
 * Duplicates are ignored silently; over-long tags and exceeding the maximum
 * are skipped and reported through `error`.
 */
export function addTags(existing: readonly string[], raw: string): AddTagsResult {
  const tags = [...existing];
  let error: string | null = null;

  for (const piece of raw.split(/[,\n]/)) {
    const tag = piece.trim();
    if (tag === "" || tags.includes(tag)) continue;

    if (tag.length > MAX_TAG_LENGTH) {
      error = `Tags can be at most ${MAX_TAG_LENGTH} characters.`;
      continue;
    }
    if (tags.length >= MAX_TAGS) {
      error = `You can add up to ${MAX_TAGS} tags.`;
      break;
    }
    tags.push(tag);
  }

  return { tags, error };
}
