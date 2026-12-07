/**
 * Types mirroring the JSON the backend actually returns (verified against
 * backend/src/routes/*.ts, not guessed). Dates arrive as ISO strings.
 */

export interface User {
  id: string;
  email: string;
  displayName: string | null;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface PromptVariable {
  id: string;
  versionId: string;
  name: string;
  description: string | null;
  defaultValue: string | null;
  required: boolean;
}

export interface PromptVersion {
  id: string;
  promptId: string;
  versionNumber: number;
  template: string;
  changeNote: string | null;
  createdAt: string;
  variables: PromptVariable[];
}

/** Version row returned inside GET /prompts/:id (no template or variables). */
export interface PromptVersionSummary {
  id: string;
  versionNumber: number;
  changeNote: string | null;
  createdAt: string;
}

/** The bare prompt row, as embedded in favorites and collection memberships. */
export interface Prompt {
  id: string;
  userId: string;
  categoryId: string | null;
  title: string;
  description: string | null;
  tags: string[];
  currentVersionId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What a prompt card needs; satisfied by every prompt-shaped response. */
export interface PromptSummary extends Prompt {
  category?: Category | null;
  currentVersion?: PromptVersion | null;
}

/** Item of GET /prompts. */
export interface PromptListItem extends Prompt {
  category: Category | null;
  currentVersion: PromptVersion | null;
}

/** Response of GET /prompts/:id. */
export interface PromptDetail extends PromptListItem {
  versions: PromptVersionSummary[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PromptListResponse {
  prompts: PromptListItem[];
  pagination: Pagination;
}

export interface Favorite {
  userId: string;
  promptId: string;
  createdAt: string;
  prompt: Prompt;
}

export interface Collection {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionPrompt {
  collectionId: string;
  promptId: string;
  addedAt: string;
  prompt: Prompt;
}

/* ---------- request payloads ---------- */

export interface RegisterInput {
  email: string;
  password: string;
  displayName?: string | undefined;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface VariableInput {
  name: string;
  description?: string | null | undefined;
  defaultValue?: string | null | undefined;
  required?: boolean | undefined;
}

export interface PromptInput {
  title: string;
  description?: string | null | undefined;
  template: string;
  categoryId?: string | null | undefined;
  tags?: string[] | undefined;
  variables?: VariableInput[] | undefined;
}

export type PromptUpdateInput = Partial<PromptInput>;

export interface PromptListParams {
  search?: string | undefined;
  categoryId?: string | undefined;
  tag?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export interface CollectionInput {
  name: string;
  description?: string | null | undefined;
}

export type CollectionUpdateInput = Partial<CollectionInput>;
