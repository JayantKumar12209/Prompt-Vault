import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiClient, HttpMethod, RequestOptions } from "../src/api/client";
import { createApi } from "../src/api/endpoints";

interface Recorded {
  method: HttpMethod;
  path: string;
  options: RequestOptions | undefined;
}

function recordingApi() {
  const calls: Recorded[] = [];
  const client: ApiClient = {
    async request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T> {
      calls.push({ method, path, options });
      return undefined as T;
    },
    setUnauthorizedHandler() {}
  };
  return { calls, api: createApi(client) };
}

test("auth endpoints use the documented paths and never trigger session-expiry handling", async () => {
  const { calls, api } = recordingApi();
  await api.auth.register({ email: "a@b.co", password: "0123456789" });
  await api.auth.login({ email: "a@b.co", password: "x" });
  await api.auth.me();
  await api.auth.logout();

  assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), [
    "POST /auth/register",
    "POST /auth/login",
    "GET /auth/me",
    "POST /auth/logout"
  ]);
  assert.ok(calls.every((c) => c.options?.suppressUnauthorized === true));
});

test("prompts.list maps filters onto the backend's query parameter names", async () => {
  const { calls, api } = recordingApi();
  await api.prompts.list({ search: "hi", categoryId: "c1", tag: "ai", page: 3, limit: 12 });

  assert.equal(calls[0]?.path, "/prompts");
  assert.deepEqual(calls[0]?.options?.query, { search: "hi", categoryId: "c1", tag: "ai", page: 3, limit: 12 });
});

test("prompt CRUD endpoints", async () => {
  const { calls, api } = recordingApi();
  await api.prompts.get("p 1");
  await api.prompts.create({ title: "T", template: "x" });
  await api.prompts.update("p1", { title: "New" });
  await api.prompts.remove("p1");

  assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), [
    "GET /prompts/p%201",
    "POST /prompts",
    "PATCH /prompts/p1",
    "DELETE /prompts/p1"
  ]);
  assert.deepEqual(calls[1]?.options?.body, { title: "T", template: "x" });
});

test("category, favorite and collection endpoints", async () => {
  const { calls, api } = recordingApi();
  await api.categories.create("Writing");
  await api.categories.rename("c1", "Code");
  await api.categories.remove("c1");
  await api.favorites.add("p1");
  await api.favorites.remove("p1");
  await api.collections.create({ name: "N", description: null });
  await api.collections.update("k1", { description: null });
  await api.collections.listPrompts("k1");
  await api.collections.addPrompt("k1", "p1");
  await api.collections.removePrompt("k1", "p1");
  await api.collections.remove("k1");

  assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), [
    "POST /categories",
    "PATCH /categories/c1",
    "DELETE /categories/c1",
    "POST /favorites/p1",
    "DELETE /favorites/p1",
    "POST /collections",
    "PATCH /collections/k1",
    "GET /collections/k1/prompts",
    "POST /collections/k1/prompts",
    "DELETE /collections/k1/prompts/p1",
    "DELETE /collections/k1"
  ]);
  assert.deepEqual(calls[0]?.options?.body, { name: "Writing" });
  assert.deepEqual(calls[8]?.options?.body, { promptId: "p1" });
});
