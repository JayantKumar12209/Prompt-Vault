import { createApiClient, normalizeBaseUrl } from "./client";
import { createApi } from "./endpoints";

/**
 * The single API client used by the whole app. The base URL comes from
 * VITE_API_BASE_URL and defaults to the same-origin "/api".
 */
export const apiClient = createApiClient({
  baseUrl: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL)
});

export const api = createApi(apiClient);
