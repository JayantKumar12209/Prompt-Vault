# Frontend Notes

React 19 + TypeScript (strict) + Vite + Tailwind CSS 4. Runtime dependencies: `react`, `react-dom`, `react-router-dom`,
`@tanstack/react-query` and the workspace package `@prompt-vault/shared`. There is no UI kit, form library or icon package
(icons are small inline SVGs in `components/ui/Icon.tsx`).

## Structure

```text
frontend/src/
├── api/          client.ts (fetch wrapper, ApiError), endpoints.ts (one function per route), types.ts, instance.ts
├── auth/         AuthContext (session state), guards (RequireAuth / PublicOnly), redirect (safe return path)
├── components/   ui/ (Button, Fields, Dialog, Toast, ...) and layout/ (AppShell, AuthLayout)
├── features/     queries.ts (cache keys + hooks), prompts/ (card, form, filler, ...), collections/
├── lib/          pure logic: validation, promptForm, variables, tags, pagination, format
├── pages/        one component per route
└── theme/        light / dark / system preference
```

## Key design decisions

1. **Same-origin `/api`.** See `docs/DEPLOYMENT.md` §1. The backend has no CORS and uses a `SameSite=Lax` cookie, so the app proxies instead of loosening security.
2. **Centralized API client** (`api/client.ts`). Always sends `credentials: "include"`, and `Content-Type: application/json` on *every* non-GET request (the backend's `originCheck` returns 415 otherwise, even for `DELETE` and `POST /auth/logout`). All failures become `ApiError` built from the backend's `{ error: { code, message, requestId } }` envelope; network failures become `ApiError(0, "NETWORK_ERROR")`.
3. **Sessions without tokens in JavaScript.** On load the app calls `GET /auth/me`; a refresh keeps you signed in because the browser keeps the HTTP-only cookie. Any 401 from a protected request clears the user and redirects to login with an "expired" notice. The query cache is cleared on logout/expiry so the next user never sees stale data. Only the theme preference is stored in `localStorage`.
4. **TanStack Query** for server state. Related screens share cache keys (`prompts`, `favorites`, `collections`) and mutations invalidate by prefix.
5. **Variables use the shared package.** The editor calls `detectVariables()` from `@prompt-vault/shared`, the same function the backend uses, so the client and server agree. `lib/variables.ts` follows the same scanning rules for highlighting, and a unit test cross-checks both implementations.
6. **URL-driven filters.** Search, category, tag and page live in the query string, so views are bookmarkable and survive refresh/back.
7. **Semantic color tokens.** Components use `bg-surface`, `text-muted`, etc.; theme switching only swaps CSS variables.

## API limitations and how the UI handles them

These are properties of the existing backend; nothing was invented to hide them.

| Limitation | UI behaviour |
| --- | --- |
| No dashboard/stats endpoint | Counts derive from `pagination.total`, `GET /favorites`, `/categories`, `/collections`. |
| Prompts have no "is favorite" flag | `GET /favorites` is fetched once; a set of ids drives the star state. |
| No tags endpoint | Tag filter options come from the 100 most recent prompts; clicking any tag on a card filters by it. |
| Prompt list sorts by `updatedAt` only | Dashboard shows "Recently updated"; a separate "recently created" list is not possible. |
| Search covers title and description only | Documented in the placeholder text; template text is not searched. |
| No `GET /collections/:id` | The detail page finds the collection in the list response. |
| Collection responses have no prompt counts; members are bare prompts | No counts on cards; member cards show no copy button or category (template not included). |
| Cannot tell which collections contain a prompt | "Add to collection" relies on the server's 409 for duplicates. |
| Version history is a list only | Versions are listed read-only; there is no way to view or restore an old version, so no such button exists. |
| No profile / password / account endpoints | Settings shows account details and logout only. |
| Favorites list is not paginated | The whole list is loaded. |

## Known gaps

- React components have no automated tests (only pure logic does); see `docs/MANUAL_TEST_CHECKLIST.md`.
- No unsaved-changes warning in the prompt editor.
- Search and filters require a round-trip per change (debounced 300 ms).
