/**
 * Centralized HTTP client for the PromptVault API.
 *
 * Responsibilities (everything the backend requires from a browser client):
 *  - credentials: "include" so the HTTP-only `pv_session` cookie is sent. The
 *    token is never read or stored by JavaScript.
 *  - Content-Type: application/json on EVERY non-GET request, even with no body
 *    (the backend's originCheck middleware rejects other content types with 415,
 *    including for DELETE and POST /auth/logout).
 *  - One consistent error type (ApiError) built from the backend's
 *    { error: { code, message, requestId } } envelope.
 *  - A single hook for expired sessions (401 on a protected call).
 *
 * The browser itself attaches the `Origin` header on state-changing requests;
 * the backend compares it to FRONTEND_ORIGIN.
 */

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  body?: unknown;
  query?: Record<string, QueryValue> | undefined;
  signal?: AbortSignal | undefined;
  /** Do not treat a 401 as an expired session (used by login/register/me/logout). */
  suppressUnauthorized?: boolean | undefined;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ApiClientConfig {
  baseUrl: string;
  fetchImpl?: FetchLike | undefined;
}

export interface ApiClient {
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
  setUnauthorizedHandler(handler: (() => void) | undefined): void;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string | undefined;

  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

/** "" -> "/api" (same-origin default); trailing slashes are removed. */
export function normalizeBaseUrl(raw: string | undefined): string {
  const value = (raw ?? "").trim();
  if (value === "") return "/api";
  return value.replace(/\/+$/, "");
}

export function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, QueryValue>
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const queryString = params.toString();
  return `${baseUrl}${path}${queryString ? `?${queryString}` : ""}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function fallbackMessage(status: number): string {
  if (status === 401) return "Please sign in to continue.";
  if (status === 403) return "This request was blocked. Make sure you are using the official site address.";
  if (status === 404) return "The requested item could not be found.";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status >= 500) return "The server ran into a problem. Please try again shortly.";
  return `The request failed (HTTP ${status}).`;
}

function toApiError(status: number, data: unknown): ApiError {
  const envelope = isRecord(data) && isRecord(data.error) ? data.error : undefined;
  const code = typeof envelope?.code === "string" ? envelope.code : `HTTP_${status}`;
  const message =
    typeof envelope?.message === "string" && envelope.message !== ""
      ? envelope.message
      : fallbackMessage(status);
  const requestId = typeof envelope?.requestId === "string" ? envelope.requestId : undefined;
  return new ApiError(status, code, message, requestId);
}

export function createApiClient(config: ApiClientConfig): ApiClient {
  const send: FetchLike = config.fetchImpl ?? ((input, init) => fetch(input, init));
  let unauthorizedHandler: (() => void) | undefined;

  async function request<T>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const init: RequestInit = { method, headers, credentials: "include" };

    if (method !== "GET") headers["Content-Type"] = "application/json";
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    if (options.signal) init.signal = options.signal;

    let response: Response;
    try {
      response = await send(buildUrl(config.baseUrl, path, options.query), init);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") throw error;
      throw new ApiError(
        0,
        "NETWORK_ERROR",
        "Could not reach the server. Check your connection and try again."
      );
    }

    if (response.status === 204) return undefined as T;

    const text = await response.text();
    let data: unknown;
    if (text !== "") {
      try {
        data = JSON.parse(text);
      } catch {
        data = undefined;
      }
    }

    if (!response.ok) {
      if (response.status === 401 && !options.suppressUnauthorized) unauthorizedHandler?.();
      throw toApiError(response.status, data);
    }

    return data as T;
  }

  return {
    request,
    setUnauthorizedHandler(handler) {
      unauthorizedHandler = handler;
    }
  };
}
