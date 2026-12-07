import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ApiError,
  buildUrl,
  createApiClient,
  normalizeBaseUrl,
  type FetchLike
} from "../src/api/client";

interface Call {
  url: string;
  init: RequestInit;
}

function setup(responder: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    const call = { url, init: init ?? {} };
    calls.push(call);
    return responder(call);
  };
  return { calls, client: createApiClient({ baseUrl: "/api", fetchImpl }) };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const headersOf = (call: Call | undefined) => (call?.init.headers ?? {}) as Record<string, string>;

test("normalizeBaseUrl defaults to the same-origin /api and trims trailing slashes", () => {
  assert.equal(normalizeBaseUrl(undefined), "/api");
  assert.equal(normalizeBaseUrl("  "), "/api");
  assert.equal(normalizeBaseUrl("/api/"), "/api");
  assert.equal(normalizeBaseUrl("https://api.example.com/api///"), "https://api.example.com/api");
});

test("buildUrl skips empty query values and encodes the rest", () => {
  assert.equal(buildUrl("/api", "/prompts"), "/api/prompts");
  assert.equal(
    buildUrl("/api", "/prompts", { search: "a b&c", tag: "", page: 2, categoryId: undefined, x: null }),
    "/api/prompts?search=a+b%26c&page=2"
  );
});

test("GET sends credentials and Accept but no Content-Type", async () => {
  const { calls, client } = setup(() => json(200, { ok: true }));
  await client.request("GET", "/prompts");

  const call = calls[0];
  assert.equal(call?.init.method, "GET");
  assert.equal(call?.init.credentials, "include");
  assert.equal(headersOf(call).Accept, "application/json");
  assert.equal(headersOf(call)["Content-Type"], undefined);
  assert.equal(call?.init.body, undefined);
});

test("DELETE without a body still declares JSON (the backend originCheck requires it)", async () => {
  const { calls, client } = setup(() => new Response(null, { status: 204 }));
  const result = await client.request<void>("DELETE", "/prompts/p1");

  assert.equal(result, undefined);
  assert.equal(headersOf(calls[0])["Content-Type"], "application/json");
  assert.equal(calls[0]?.init.body, undefined);
});

test("POST serializes the body as JSON", async () => {
  const { calls, client } = setup(() => json(201, { category: { id: "c1" } }));
  await client.request("POST", "/categories", { body: { name: "Writing" } });

  assert.equal(headersOf(calls[0])["Content-Type"], "application/json");
  assert.equal(calls[0]?.init.body, JSON.stringify({ name: "Writing" }));
});

test("error envelopes become ApiError with code, message and request id", async () => {
  const { client } = setup(() =>
    json(409, { error: { code: "CATEGORY_ALREADY_EXISTS", message: "A category with this name already exists.", requestId: "req-1" } })
  );

  await assert.rejects(client.request("POST", "/categories", { body: { name: "x" } }), (error: unknown) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 409);
    assert.equal(error.code, "CATEGORY_ALREADY_EXISTS");
    assert.equal(error.message, "A category with this name already exists.");
    assert.equal(error.requestId, "req-1");
    return true;
  });
});

test("non-JSON error bodies fall back to a friendly message", async () => {
  const { client } = setup(() => new Response("<html>Bad gateway</html>", { status: 502 }));

  await assert.rejects(client.request("GET", "/prompts"), (error: unknown) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 502);
    assert.equal(error.code, "HTTP_502");
    assert.match(error.message, /server ran into a problem/i);
    return true;
  });
});

test("a 401 on a protected call notifies the unauthorized handler exactly once", async () => {
  const { client } = setup(() => json(401, { error: { code: "UNAUTHENTICATED", message: "Authentication is required" } }));
  let notified = 0;
  client.setUnauthorizedHandler(() => {
    notified += 1;
  });

  await assert.rejects(client.request("GET", "/prompts"), ApiError);
  assert.equal(notified, 1);
});

test("a 401 with suppressUnauthorized (login, me) does not notify the handler", async () => {
  const { client } = setup(() => json(401, { error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect" } }));
  let notified = 0;
  client.setUnauthorizedHandler(() => {
    notified += 1;
  });

  await assert.rejects(client.request("POST", "/auth/login", { body: {}, suppressUnauthorized: true }), ApiError);
  assert.equal(notified, 0);
});

test("network failures become ApiError(0, NETWORK_ERROR)", async () => {
  const client = createApiClient({
    baseUrl: "/api",
    fetchImpl: async () => {
      throw new TypeError("Failed to fetch");
    }
  });

  await assert.rejects(client.request("GET", "/prompts"), (error: unknown) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 0);
    assert.equal(error.code, "NETWORK_ERROR");
    return true;
  });
});

test("aborted requests are rethrown untouched, not reported as network errors", async () => {
  const abort = Object.assign(new Error("aborted"), { name: "AbortError" });
  const client = createApiClient({
    baseUrl: "/api",
    fetchImpl: async () => {
      throw abort;
    }
  });

  await assert.rejects(client.request("GET", "/prompts"), (error: unknown) => error === abort);
});
