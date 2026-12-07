import type { ApiClient } from "./client";
import type {
  Category,
  Collection,
  CollectionInput,
  CollectionPrompt,
  CollectionUpdateInput,
  Favorite,
  LoginInput,
  PromptDetail,
  PromptInput,
  PromptListParams,
  PromptListResponse,
  PromptUpdateInput,
  RegisterInput,
  User
} from "./types";

const segment = (id: string): string => encodeURIComponent(id);

/** One function per backend endpoint, typed with the real response envelopes. */
export function createApi(client: ApiClient) {
  return {
    auth: {
      register: (input: RegisterInput) =>
        client.request<{ user: User }>("POST", "/auth/register", {
          body: input,
          suppressUnauthorized: true
        }),
      login: (input: LoginInput) =>
        client.request<{ user: User }>("POST", "/auth/login", {
          body: input,
          suppressUnauthorized: true
        }),
      me: () => client.request<{ user: User }>("GET", "/auth/me", { suppressUnauthorized: true }),
      logout: () => client.request<void>("POST", "/auth/logout", { suppressUnauthorized: true })
    },

    prompts: {
      list: (params: PromptListParams = {}) =>
        client.request<PromptListResponse>("GET", "/prompts", {
          query: {
            search: params.search,
            categoryId: params.categoryId,
            tag: params.tag,
            page: params.page,
            limit: params.limit
          }
        }),
      get: (id: string) => client.request<{ prompt: PromptDetail }>("GET", `/prompts/${segment(id)}`),
      create: (input: PromptInput) =>
        client.request<{ prompt: { id: string } }>("POST", "/prompts", { body: input }),
      update: (id: string, input: PromptUpdateInput) =>
        client.request<{ prompt: { id: string } }>("PATCH", `/prompts/${segment(id)}`, { body: input }),
      remove: (id: string) => client.request<void>("DELETE", `/prompts/${segment(id)}`)
    },

    categories: {
      list: () => client.request<{ categories: Category[] }>("GET", "/categories"),
      create: (name: string) =>
        client.request<{ category: Category }>("POST", "/categories", { body: { name } }),
      rename: (id: string, name: string) =>
        client.request<{ category: Category }>("PATCH", `/categories/${segment(id)}`, { body: { name } }),
      remove: (id: string) => client.request<void>("DELETE", `/categories/${segment(id)}`)
    },

    favorites: {
      list: () => client.request<{ favorites: Favorite[] }>("GET", "/favorites"),
      add: (promptId: string) =>
        client.request<{ favorite: Favorite }>("POST", `/favorites/${segment(promptId)}`),
      remove: (promptId: string) => client.request<void>("DELETE", `/favorites/${segment(promptId)}`)
    },

    collections: {
      list: () => client.request<{ collections: Collection[] }>("GET", "/collections"),
      create: (input: CollectionInput) =>
        client.request<{ collection: Collection }>("POST", "/collections", { body: input }),
      update: (id: string, input: CollectionUpdateInput) =>
        client.request<{ collection: Collection }>("PATCH", `/collections/${segment(id)}`, { body: input }),
      remove: (id: string) => client.request<void>("DELETE", `/collections/${segment(id)}`),
      listPrompts: (id: string) =>
        client.request<{ collectionPrompts: CollectionPrompt[] }>(
          "GET",
          `/collections/${segment(id)}/prompts`
        ),
      addPrompt: (id: string, promptId: string) =>
        client.request<{ collectionPrompt: CollectionPrompt }>(
          "POST",
          `/collections/${segment(id)}/prompts`,
          { body: { promptId } }
        ),
      removePrompt: (id: string, promptId: string) =>
        client.request<void>("DELETE", `/collections/${segment(id)}/prompts/${segment(promptId)}`)
    }
  };
}

export type Api = ReturnType<typeof createApi>;
