# Manual Test Checklist

Run against a local stack (`npm run dev:backend`, `npm run dev:frontend`, open <http://localhost:5173>)
and again on the deployed site. Use a fresh account. Tick each item only after you have actually done it.

## Authentication and sessions
- [ ] Open `/` while logged out → redirected to `/login`.
- [ ] Open `/prompts?page=2` while logged out, log in → land on `/prompts?page=2`.
- [ ] Register with a short password → inline error; with mismatched confirmation → inline error.
- [ ] Register successfully → land on the dashboard, signed in.
- [ ] Register the same email again → readable server error.
- [ ] Wrong password at login → "email or password is incorrect"-style error, no redirect.
- [ ] Password visibility toggle shows/hides the password (keyboard accessible).
- [ ] **Refresh** on any page → still signed in.
- [ ] DevTools → Application: no token in localStorage/sessionStorage; `pv_session` cookie is HttpOnly.
- [ ] Visit `/login` while signed in → redirected to the dashboard.
- [ ] Log out (sidebar and Settings) → back at login; browser Back does not reveal data.
- [ ] Expired session: delete the `pv_session` cookie, click any link → login page with the "session expired" notice.
- [ ] 11 failed logins in 15 minutes → friendly rate-limit message.

## Prompts
- [ ] Create a prompt with title + template only → success toast, detail page.
- [ ] Template `Explain {{topic}} to {{ audience }}` → both variables detected live; unchecking Required and setting a default persists after save.
- [ ] Template with `{{1bad}}` → blocked with a clear message.
- [ ] Rename a placeholder while editing → old settings don't leak into the new variable.
- [ ] Add/remove tags (Enter, comma, Backspace, ✕); duplicates ignored; 21st tag rejected.
- [ ] Edit title only → no new version; edit template → new version appears in history as "Current".
- [ ] Copy prompt → clipboard contains the raw template; "Copy with values" fills variables and blocks when a required one is empty.
- [ ] Delete → confirmation dialog (Esc and Cancel close it) → prompt gone from list, favorites and collections.
- [ ] Open another user's prompt URL / a random id → error state, no data.

## List, search, filters, pagination
- [ ] With 0 prompts → empty state with create button.
- [ ] Create 13+ prompts → pagination appears; page and filters persist after refresh.
- [ ] Search matches title and description (not template text); no match → empty state with "Clear filters".
- [ ] Category and tag filters work alone and together; clicking a tag on a card filters.
- [ ] Delete the only prompt on the last page → page steps back automatically.

## Favorites
- [ ] Star/unstar from list, detail and Favorites page; state stays consistent everywhere.
- [ ] Dashboard favorites count updates.

## Categories
- [ ] Create, rename (inline), duplicate name → error shown, delete with confirmation.
- [ ] Deleting a category keeps its prompts, now uncategorized.
- [ ] "View prompts" link filters the prompt list.

## Collections
- [ ] Create with/without description; duplicate name → error; edit; delete (prompts survive).
- [ ] On a prompt page, add it to a collection; adding again shows an "already in" notice.
- [ ] Collection page: search and add prompts; remove a prompt; empty state when none.
- [ ] Unknown collection id → "Collection not found".

## Dashboard, settings, UX
- [ ] Dashboard counts match the other pages; recent list shows the 5 latest updates.
- [ ] Settings shows email/display name; theme Light/Dark/System persists after refresh; no flash on reload.
- [ ] Mobile width (~375px): navigation drawer opens/closes, no horizontal scrolling, forms usable.
- [ ] Keyboard only: skip link, focus rings, dialog focus trap and Esc work.
- [ ] Stop the backend → friendly error states with Try again; restart → retry succeeds.
