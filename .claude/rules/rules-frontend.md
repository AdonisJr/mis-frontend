# rules-frontend.md — mis-frontend (Vue 3 + Vite, frontend)

<!-- Refreshed 2026-11-27 from wiki/raw/repo-profiles/fe.rules-draft.md (repo-analyzer, branch mis-29) merged with the onboarding rules: §9 Lagoon & Gold (decided 2026-12-02) and the RFID realtime checklist are kept verbatim. Every rule cites a file, or says "framework default" or "decided <date>". Edit freely, and keep the citations. -->

Binding for every agent and human working in this repo. `rules-common.md` applies too; where they conflict, this file wins for this repo.

---

## 1. Stack

- Language / runtime: JavaScript ES modules, no TypeScript (`package.json` `"type": "module"`); Node 20.19+ or 22.12+ for Vite 8 (`README.md`, `AGENTS.md` Work Guidance).
- Framework: Vue ^3.5.42 `<script setup>` SFCs on Vite ^8.3.0; vue-router ^5.4, Pinia ^4.1, axios ^1.20, Tailwind ^4.3.3 via `@tailwindcss/vite`, vue-toastification 2.0.0-rc.5, `@lucide/vue`, `@fontsource-variable/fraunces` + `@fontsource-variable/plus-jakarta-sans`; laravel-echo ^2.4 + pusher-js ^8.6 installed for the RFID flow (`package.json`). No Vuetify, no component library (`rules-frontend.md` §1, `README.md`).
- Package manager: npm (`package-lock.json`); keep `.npmrc` `legacy-peer-deps=true`.
- Database: none — all data from mis-backend at `VITE_API_URL` (`.env.example`).
- Commands: dev `npm run dev` (5173) · test `npm test` (`vitest run`) · lint none · build `npm run build` (`package.json`).

## 2. Layer Chain (build order)

1. api-service
2. store? (only cross-page state)
3. component
4. view
5. route
6. layout? (only when the shell, top bar or nav changes)

Side layer, built alongside whichever layer needs it: **util** (`src/utils/`, pure, unit-tested) (`AGENTS.md` Local Contracts).

| Layer | Folder | Naming | Base / Wiring | Example |
|---|---|---|---|---|
| util | `src/utils/` | `<domain>Form.js`, `<domain>Search.js`, `<domain>Display.js` (+ special: `moneyDisplay.js`, `dateDisplay.js`, `roleAccess.js`, `csvExport.js`); co-located `<name>.test.js` | named exports, no Vue/DOM/HTTP imports; imported by views/components/stores | `src/utils/roomForm.js`, `src/utils/roomSearch.js` |
| api-service | `src/services/` | `http.js` + `<domain>Service.js`; verb-named `async` exports (`fetchX`, `fetchAllX`, `createX`, `updateX`, `deleteX`, `deactivateX`/`reactivateX`) | `import http from '@/services/http.js'`; path constants; `return response.data` | `src/services/roomService.js` |
| store | `src/stores/` | `<name>Store.js` → `use<Name>Store` | Pinia options API (`defineStore(id, { state, getters, actions })`), `createPinia()` in `src/main.js` | `src/stores/schoolYearStore.js` |
| component | `src/components/[modal/]` | PascalCase `.vue`; families `<Domain>FilterBar`, `<Domain>FormFields`, `<Domain>RowActions`, `<Domain>…Result/Totals/List` | `<script setup>`, `defineProps`/`defineEmits`/slots | `src/components/RoomRowActions.vue`, `src/components/modal/Modal.vue` |
| view | `src/views/` (flat) | `<Name>View.vue`; embedded, non-routed `<Name>ModalView.vue` / `<Name>PanelView.vue` | `<script setup>`; page state in `ref`s; calls services | `src/views/RoomsView.vue`, `src/views/EnrollmentEnrollModalView.vue` |
| route | `src/routeNames.js`, `src/routeRoles.js`, `src/router.js` | `*_ROUTE_NAME` constants (PascalCase values), kebab-case paths, numeric params `(\\d+)` | child of the `MainPanelLayout` route, lazy `() => import('@/views/…')`, `meta: { roles: ROUTE_ROLES[NAME], title, isPrintable? }` | `src/router.js` |
| layout | `src/layout/`, `src/layout/sidebar/` | `MainPanelLayout.vue`, `MainTopBar.vue`, `MainSidebar.vue` + `navConfig.js` | `NAV_ITEMS` filtered by `listVisibleNavItems` | `src/layout/sidebar/navConfig.js` |

## 3. Layer Rules

- **util**
  - Pure: no Vue, DOM, HTTP or store imports, so it runs under Vitest's node environment (`AGENTS.md` utils block, `vite.config.js`).
  - Form modules own client rules and return Laravel-shaped `{ field: [message] }` errors and the request payload (never `is_active`, never `rfid`) (`src/utils/roomForm.js`, `AGENTS.md`).
  - Catalogs mirroring backend enums are frozen and commented as mirrors (`src/utils/subjectDisplay.js`, `src/utils/accountDisplay.js` per `AGENTS.md`).
  - Money is integer cents via `src/utils/moneyDisplay.js` (`AGENTS.md`).
  - Helpers already defined in another domain's util are imported from there rather than duplicated (`src/utils/roomForm.js` → `sectionForm.js`; `src/utils/roomSearch.js` reuses `pickOptionValue` of `subjectSearch.js` per `AGENTS.md`).
- **api-service**
  - Only services make HTTP calls; exactly one axios client, `src/services/http.js`, `baseURL = import.meta.env.VITE_API_URL` (`rules-frontend.md` §3; grep: `axios` imported only in `http.js`).
  - Return `response.data`; let errors reject unchanged with the server message (`rules-frontend.md` §3, `src/services/roomService.js`).
  - Validate path ids before the request (`assert<Entity>Id` throwing `Error`) (`src/services/roomService.js`, `gradingService.js` per `AGENTS.md`).
  - Unpaged pickers use a `fetchAll<Entities>` that walks page 1…`meta.last_page` and merges (`programService.js`, `accountService.js` per `AGENTS.md`).
  - `http.js` interceptors own auth reactions: 401 → clear session + toast + `/login`; 403 → toast, session kept; `skipAuthHandling: true` bypasses (`src/services/http.js`).
- **realtime (api-service)** — Echo `broadcaster: 'pusher'`, config only from `VITE_PUSHER_*`; channel `rfid`, event `AssignRfid`, UID in `e.message`; `POST /rfid/open` → listen → `PUT /students/rfid/{id}` → `POST /rfid/close` on modal close; leave the channel on unmount (`rules-frontend.md` §3, `AGENTS.md` Realtime contract). Not yet implemented (no Echo import in `src/`).
- **store**
  - Only cross-page state; page lists stay in view `ref`s (`rules-frontend.md` §3).
  - `authStore.js` is the only code touching `localStorage` (`AGENTS.md` stores block; grep).
  - Async loaders use a request-version counter to drop stale responses (`src/stores/schoolYearStore.js`).
- **component**
  - Presentational: props in, emits/slots out; no service or store imports (`rules-frontend.md` §3; grep finds none).
  - Row-action components emit only; the view owns confirm dialogs and calls (`src/components/RoomRowActions.vue`).
  - Reuse `DataTable.vue`, `TablePagination.vue`, `TabList.vue`, `modal/Modal.vue`, `modal/ConfirmDialog.vue` (`AGENTS.md` components block).
- **view**
  - Data only through services; loading state per async call; toast on success and failure (`rules-frontend.md` §3).
  - Skip the toast for 401/403 (already toasted by `http.js`); 422 → `fieldErrors` on the form (`toastRequestError` in `src/views/RoomsView.vue`).
  - Guard list loads with a request id; debounce search (300 ms); re-request the last page when the current page is beyond `meta.last_page` (`src/views/RoomsView.vue`).
  - Modals that load or save data are embedded `*ModalView.vue` sub-views (not routed) that call services and toast themselves (`AGENTS.md` views block, `src/views/EnrollmentEnrollModalView.vue`).
  - Named constants for every message, title and class string (`src/views/RoomsView.vue`; `rules-common.md` §7).
- **route**
  - New guarded page: constant in `routeNames.js`, entry in `ROUTE_ROLES` (`routeRoles.js`), child of `MainPanelLayout` with its own `meta.roles` + `meta.title`; never a role list or route-name literal in `router.js` or `navConfig.js` (`AGENTS.md` Work Guidance, `src/router.js`).
  - Printable pages set `meta.isPrintable` (shell hidden on print) and use the `print-page-statement` / `print-page-class-record` utilities (`src/router.js`, `src/style.css` per `AGENTS.md`).
- **layout** — menu entries only via `NAV_ITEMS` in `src/layout/sidebar/navConfig.js`, filtered by role; group order and item placement as recorded in `AGENTS.md` layout block.
- **Styling** — Tailwind utilities only; Lagoon & Gold tokens from `src/style.css` `@theme`; status chips, buttons, inputs, focus ring per `rules-frontend.md` §9; icons `@lucide/vue` only.
- **Imports** — `@/` alias for everything under `src/` (`vite.config.js`; grep finds no `./` or `../` imports).

## 4. Data & Validation

- Where input is validated: client rules in `src/utils/<domain>Form.js`, applied in the view before the service call; mis-backend is authoritative and its 422 errors are shown on the fields (`src/views/RoomsView.vue`, `rules-frontend.md` §4).
- Where persistence happens: mis-backend, through services (`rules-frontend.md` §4).
- Response / error shape: services return `response.data` with a resource wrapper key (`{rooms, meta}`, `{room}`); Laravel 422 `{message, errors}`; 204 on delete (`AGENTS.md` services block).
- Pagination / unbounded queries: server pagination with `meta` + `TablePagination.vue`; `fetchAll*` walkers only for pickers and grouped views (`AGENTS.md`, `src/views/ChartOfAccountsView.vue` per `AGENTS.md`).

## 5. Cross-cutting

- Auth: Sanctum bearer token attached in `src/services/http.js`; session restored once per load by the `router.js` guard (`authStore.restoreSession`).
- Authorisation / permissions: `ROUTE_ROLES` in `src/routeRoles.js` → `meta.roles`; guard sends wrong-role users to their landing page; landing precedence and role constants in `src/utils/roleAccess.js`; in-page write gates use role-group exports (`ADMIN_REGISTRAR_ROLES`, `PAYMENT_RECORDER_ROLES`, `ACCOUNTING_ROLES`…) (`AGENTS.md` routeRoles line).
- Scoping / tenancy: none; school-year/term filters default to the active period from `schoolYearStore` (`AGENTS.md`).
- Logging: no client logger, no `console.*`/`debugger`; failures reach the user by toast (`rules-frontend.md` §5; grep finds none). Overrides the `Logger.error` example in `rules-common.md` §15.
- Config / secrets: never hardcode; read `import.meta.env.VITE_*` and document each in `.env.example`; never read `.env` (`rules-frontend.md` §5, `.gitignore`).

## 6. Tests

- Framework: Vitest 5.0.5, `environment: 'node'`, `include: ['src/**/*.test.js']`; `npm test` (`vite.config.js`, `package.json`).
- Location & naming: co-located `<name>.test.js`; every `src/utils/` module has one; services tested with `vi.mock('@/services/http.js')` asserting path, params and returned data (`src/services/roomService.test.js`); also `src/routeRoles.test.js`, `src/layout/sidebar/navConfig.test.js`.
- Required per change: new/changed util and service functions get tests; `npm test` and `npm run build` pass; changed pages checked by hand in `npm run dev` against mis-backend (`rules-frontend.md` §6, `AGENTS.md` Verification).
- Fixtures / factories: inline constants in tests; shared `src/utils/grade-computation.json` must stay byte-identical with mis-backend `tests/Fixtures/grade-computation.json` (`AGENTS.md` utils block).

## 7. Prohibitions

- No HTTP from components or views; no `axios.create` outside `src/services/http.js` (`rules-frontend.md` §7).
- No service or store imports in `src/components/` (`rules-frontend.md` §3, `AGENTS.md` components block).
- No Vuetify (`rules-frontend.md` §7).
- No `console.*` / `debugger` (`rules-frontend.md` §7).
- No hardcoded API URLs, Pusher keys or clusters (`rules-frontend.md` §7).
- No relative `../` imports into `src/` (`rules-frontend.md` §7).
- No route-name literals outside `src/routeNames.js` (except `'Login'` in `http.js`) and no role lists outside `src/routeRoles.js` / `src/utils/roleAccess.js` (`AGENTS.md`).
- No `localStorage` outside `src/stores/authStore.js` (`AGENTS.md` stores block).
- No Vue/DOM/HTTP imports in `src/utils/` (`AGENTS.md` utils block).
- No raw hex/rgb, arbitrary values or inline style colors; no second accent, no gradients except the `plaid` utility and the Login hero overlay, no emoji or card shadows (`rules-frontend.md` §7, §9).
- No reading or committing `.env`; do not copy `enrollment-fe` code blindly (`rules-frontend.md` §7).

## 8. Self-Audit Checklist

- [ ] `<script setup>`; all imports via `@/`
- [ ] HTTP only through a `src/services/<domain>Service.js` function on `http.js`; returns `response.data`; id guard on `{id}` paths
- [ ] Components import no service or store; row actions emit only
- [ ] Every async call in a view has a loading state, a stale-response guard and toasts (401/403 left to `http.js`, 422 on fields)
- [ ] New page: `routeNames.js` constant + `ROUTE_ROLES` entry + `MainPanelLayout` child with `meta.roles`/`meta.title` (+ `NAV_ITEMS` if in menu)
- [ ] New pure logic in `src/utils/` with a co-located `.test.js`; service changes covered in the service test
- [ ] `VITE_*` only for config; new variables in `.env.example`
- [ ] Lagoon & Gold tokens only; status chips with words; focus ring; works at 400px
- [ ] RFID flow: channel opened before the prompt shows; missing UID refused before the PUT; list refreshed after assignment; `/rfid/close` called on modal close; Echo channel left on unmount
- [ ] No `console.*`, `debugger`, hardcoded URL or key
- [ ] Files ≤ 500 lines (hard 550), functions ≤ 40 lines, ≤ 2 args (`rules-common.md` §2, §3, §13)
- [ ] `npm test` and `npm run build` pass (Node ≥ 20.19)
- [ ] `AGENTS.md` updated when a route, service, component, util or contract changed (DOX)

## 9. Visual Design — Lagoon & Gold (decided 2026-12-02, MIS-40)

Light, calm office software with the school's own palette: a cream page, white surfaces, a deep lagoon-green accent and a dark lagoon sidebar. Gold is decoration only (the active nav bar, the emblem, large text on dark). Titles use Fraunces; everything else Plus Jakarta Sans. Source of the palette: `srphs-website/src/app/globals.css`.

**Theme tokens** — defined once in `src/style.css` with Tailwind v4 `@theme`, then used as classes (`bg-surface`, `text-ink-muted`, `bg-accent`…). Components never use hex values.

- Palette (copied as-is from the website): `lagoon-50…950`, `uniform-50/100/500/600/700/800/900`, `cream`, `parchment`, `gold`, `gold-soft`.
- Semantic, literal hex: `page #fbf8f1` (cream), `surface #ffffff`, `line #e4e0d4`, `ink #102b28`, `ink-muted #5b6b67`, `accent #12514f` (lagoon-800), `accent-soft #effcfb` (lagoon-50), `on-accent #fbf8f1`, `focus #1aa8a3` (lagoon-500), `success #1a6433` / `success-soft #effaf2`, `warning #7a4b00` / `warning-soft #f2dc9b`, `danger #b42318` / `danger-soft #fdecea`, `neutral #475467` / `neutral-soft #f3ecdc`.
- Fonts: `--font-sans: "Plus Jakarta Sans Variable", ui-sans-serif, system-ui, "Segoe UI", sans-serif`; `--font-display: "Fraunces Variable", ui-serif, Georgia, serif`; `--font-mono` unchanged (RFID UIDs, codes).
- Utility `plaid` (the green school plaid, drawn in CSS) for ribbons and strips.

**Status chips** (semantic, separate from the accent — same everywhere): success `bg-success-soft text-success` (Present, Posted, Active), warning `bg-warning-soft text-warning` (Late), danger `bg-danger-soft text-danger` (Absent, Void), neutral `bg-neutral-soft text-neutral` (Timed out, Draft). Pill shape `rounded-full px-2.5 py-0.5 text-xs font-bold`. Never color alone — always a word.

**Shell** (`src/layout/MainPanelLayout.vue`):
- Sidebar `w-58` (≈232px), `bg-lagoon-950 border-r border-lagoon-900`; header with the `SchoolEmblem` (`text-gold-soft`), `SRPHS` in Fraunces and a `MIS` caption; group headings uppercase `text-xs tracking-wider text-cream/50`; items `rounded-md px-2.5 py-2 text-sm` with an icon, `text-cream/80 hover:bg-lagoon-900`; active item `border-gold bg-lagoon-800 font-semibold text-cream` with the 3px gold left bar; a `plaid` strip at the bottom. Items come from one nav config filtered by the user's roles.
- Below `md`, the sidebar collapses to an icon rail / drawer (same look); it never pushes the page sideways.
- Top bar `bg-surface border-b border-line px-6 py-3.5`: breadcrumb + page title (`font-display text-lg font-semibold`) on the left; school-year badge, scanner status and user menu (initials avatar, name, roles, Logout) on the right.
- Content `p-6 gap-4` (`p-3.5` on phones), on `bg-page`.
- Login is a split screen: campus photo panel with the emblem, school name and vision, and a cream form side; the Dashboard opens with a welcome banner (`bg-lagoon-900`, campus photo at 20 % opacity, plaid edge).

**Components**:
- Cards and panels: `bg-surface border border-line rounded-lg` — no shadow. Panel header row `px-4 py-3 border-b border-line` with title left, actions right.
- Tables: header `text-xs uppercase tracking-wider text-ink-muted bg-parchment`, rows `border-t border-line hover:bg-accent-soft`, `tabular-nums` for times and counts, UIDs in `font-mono text-xs`; wrap wide tables in `overflow-x-auto`. Selected tab / row: `bg-accent-soft`.
- Buttons: primary `bg-accent text-on-accent rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent/90`; secondary `border border-line bg-surface`; destructive `bg-danger text-on-accent hover:bg-danger/90`. One primary button per view area.
- Inputs: `border border-line rounded-md bg-surface px-3 py-2`, label above, error text `text-danger text-xs` below.
- Focus: every interactive element shows `focus-visible:ring-2 ring-focus ring-offset-1`.
- Radius scale: `rounded-md` (controls), `rounded-lg` (cards), `rounded-full` (chips, avatars). Nothing larger.
- Print: a global `@media print` rule forces black on white (no background, black text, no shadow) so the cream page, lagoon panels, plaid and tinted headers never reach paper; campus photos carry `print:hidden`.

**Typography**: Fraunces (`@fontsource-variable/fraunces/opsz.css`) for page and document titles, Plus Jakarta Sans (`@fontsource-variable/plus-jakarta-sans`) for the rest, both self-hosted and imported once in `src/main.js`; system font fallback. Sizes: page title `font-display text-lg font-semibold`, modal title `font-display text-base font-semibold`, panel title `text-sm font-bold`, body `text-sm`, captions `text-xs`. Numbers in tables and stat tiles use `tabular-nums`.

**Icons**: `@lucide/vue` only (replaces the deprecated `lucide-vue-next`, decided 2026-11-01), 16–18px, `stroke-width` default; no emoji.

**Contrast (WCAG 2.x, text needs ≥ 4.5:1)**: ink on cream 14.16 · ink on white 15.02 · ink on parchment 12.76 · ink on accent-soft 14.29 · ink-muted on cream 5.29 / white 5.61 / parchment 4.77 / accent-soft 5.34 · accent on white 9.07 / cream 8.55 / accent-soft 8.63 · on-accent on accent 8.55 · on-accent on accent/90 (over white) 6.56 · success on success-soft 6.73 · warning on warning-soft 5.46 · danger on danger-soft 5.75 / white 6.57 / cream 6.20 · neutral on neutral-soft 6.53 · on-accent on danger 6.20 / danger/90 5.26 · cream on lagoon-950 15.09 / lagoon-900 12.28 / lagoon-800 8.55 · cream/80 on lagoon-950 10.04 / lagoon-900 8.39 · cream/50 on lagoon-950 4.75 · gold-soft on lagoon-950 11.81 / lagoon-900 9.61 · lagoon-800 on lagoon-100 7.88. Non-text: focus (lagoon-500) on white 2.93 / cream 2.76 (accepted gap, MIS-40) / lagoon-950 5.47. Gold on cream is 2.50, so gold is never used for text on light backgrounds. The `line` token is a divider colour; input borders keep the Ledger-era low contrast.
