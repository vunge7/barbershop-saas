# Barbershop SaaS (web) — agent instructions

Web app (Next.js) for the multi-tenant SaaS that runs a barbershop and beauty salon: professionals, service visits,
expenses and the automatic split of monthly revenue between professionals, partners, expenses and rent.
Personal project (not part of DVML).

The API, the infrastructure (PostgreSQL, Keycloak, MinIO), the business rules, the data model and the execution plan
(`docs/MVP-PLAN.md`) live in the backend repository: https://github.com/vunge7/barbershop-service. Read its
`CLAUDE.md` before changing anything that touches a business rule. Do not change those rules on your own.

## Language rules

| What | Language |
| --- | --- |
| Components, functions, variables, types, routes | English |
| Documentation (`README.md`, this file), commit messages, PR descriptions | English |
| Code comments | Portuguese |
| User-facing text in the UI | Portuguese (Angola, `pt-AO`) |

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, `clsx`, server actions, `fetch` (no axios). Hosted on Vercel
(region `fra1`, next to the API's VPS). `AGENTS.md` applies: this Next.js version differs from older ones, read
`node_modules/next/dist/docs/` before writing code.

## Layout

```
/
├── CLAUDE.md, AGENTS.md, vercel.json
└── src/
    ├── proxy.ts            # renews the access token, redirects to login on protected pages
    ├── app/auth/...        # OIDC login (Authorization Code + PKCE), callback, logout
    ├── app/(app)/...       # dashboard, visits, expenses, settings, me
    ├── components/         # ActionForm, UI primitives
    └── lib/                # config (env), api client, tokens, formatting, types
```

## Mandatory conventions

- **The browser never calls the API.** Pages and server actions call it through `src/lib/api.ts` (`API_URL`) with
  the access token from the httpOnly cookies. The tenant comes from the token; never send it in a request.
- **Caching** (Cache Components are on): pages read through `query()` (`'use cache: private'`, tagged with the first
  path segment, kept 5 minutes in the browser, the minimum for the data to enter the prefetched App Shell, never
  stored on the server). The bottom menu links use `prefetch={true}` so a click shows the page without a round trip. Server actions write through `api()` and
  then call `invalidate(...)` with every resource they touched. Never put the token in a plain `use cache` scope.
  A route that reads the session must sit behind `<Suspense>` (`loading.tsx`, or the `(app)` layout's `AppFrame`).
- **Money** arrives and is sent as a decimal `string` (Kwanza, AOA). Never do arithmetic with `number` on amounts.
- **Roles** (Keycloak realm roles): `PARTNER`, `MANAGER`, `CASHIER`, `PROFESSIONAL`. Hide what a role cannot use;
  the API enforces the same rules. `PROFESSIONAL` only sees their own visits and amounts.
- **Uploads**: a Vercel function accepts at most ~4.5 MB per request. Files go through `ActionForm` (or a form
  that calls `prepareUploads`, like `VisitForm`), which compresses images in the browser
  (`src/lib/compress-image.ts`) and refuses anything above 4 MB. Server actions send them with `src/lib/receipts.ts`.
- **Receipt photos** (rule agreed with the shop): required for every expense and for visits not paid in cash;
  lists offer "Anexar foto" for records still without one.
- **Errors**: server actions return `ActionState` (`runAction` in `src/lib/api.ts`) and show the API's message.

## Commands

```bash
npm run dev                  # web at http://localhost:3000 (needs the API, Keycloak and MinIO: see barbershop-service)
npm run lint && npm run build
```

## How to work

1. Work in small steps. One commit per completed task, message in English, imperative mood.
2. A task is done only when `npm run lint && npm run build` pass and its acceptance criteria are met. When the task
   is part of the MVP plan, tick the box in `docs/MVP-PLAN.md` in the backend repository.
3. Do not add dependencies outside the stack without explaining why.
4. Release = merge into `main` and push; Vercel deploys `main` to production and every other branch to a preview.
