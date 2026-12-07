# MVP plan — Barbershop SaaS

MVP goal: close a full month of the barbershop in the system, with the split approved by both partners,
without using Excel. Business rules, naming and conventions: see `CLAUDE.md`.

Run the phases in order. Every phase ends with `./mvnw verify` and `npm run build` passing.

---

## Phase 0 — Repository foundation

- [x] Create the folder layout described in `CLAUDE.md` and a `.gitignore` for Java, Node and `.env`.
- [x] `backend/`: Spring Boot 3 project (Java 17, Maven) with web, validation, data-jpa, security,
      oauth2-resource-server, flyway, postgresql, actuator and testcontainers. Base package `ao.barbershop`.
- [x] `application.yml` with profiles `dev` (points to `docker-compose.yml`) and `test` (Testcontainers).
- [x] Migration `V1__base.sql` with the `tenant` table.
- [x] `frontend/`: Next.js with TypeScript, App Router, Tailwind, ESLint; a simple home page (UI text in Portuguese).
- [x] `infra/keycloak/realm-barbershop.json`: realm `barbershop`, clients `barbershop-web` (public, PKCE) and
      `barbershop-api` (bearer-only), roles `PARTNER`, `MANAGER`, `CASHIER`, `PROFESSIONAL`, a mapper that puts
      the `tenant_id` user attribute in the token, 2 test tenants with one user per role.
      Mount the file in the compose Keycloak with `--import-realm`.
- [x] `README.md` with a 5-step startup guide.

**Acceptance:** `docker compose up -d` + `./mvnw spring-boot:run` start with no errors; `/actuator/health`
returns UP; `npm run dev` shows the home page; logging in to Keycloak with a test user works.

## Phase 1 — Tenant, security and audit (`shared`, `company`)

- [x] `TenantContext` filled from the JWT `tenant_id` claim; a request without the claim → 403.
- [x] Hibernate filter `tenantFilter` enabled automatically on each request; base entity `TenantEntity`
      with `tenant_id` set in `@PrePersist` from the context.
- [x] Map Keycloak roles to `GrantedAuthority` (`ROLE_PARTNER`, ...).
- [x] Entities `AppUser` and `UserRole`; `GET /api/v1/me` returns the current user and roles.
- [x] `audit_log` and a reusable `AuditService`.
- [x] Global error handling with `ProblemDetail`.

**Acceptance:** an integration test with two tenants proves A cannot see B's data; tests prove that a request
without a token returns 401 and one without a tenant claim returns 403.

## Phase 2 — Master data (`partners`, `professionals`, `catalog`, `expenses`, `closing`)

- [x] CRUD for partners (linked to a user, active/inactive).
- [x] CRUD for professionals: specialty, pay type (only `COMMISSION` for now), optional user.
- [x] CRUD for services: name, category, price, duration.
- [x] CRUD for expense categories with type `FIXED`/`VARIABLE` and default envelope (`EXPENSES` or `RENT`).
- [x] `split_rule`: create a rule set with `valid_from`; validate the sum = 100.00%; destination `PARTNER`
      requires `partner_id`. Seed for the test tenants: 40/20/20/15/5.
- [x] Permissions: `PARTNER` and `MANAGER` write; `CASHIER` and `PROFESSIONAL` only read services.

**Acceptance:** validation tests (rule sets adding up to 99% or 101% are rejected with 422);
permission tests per role.

## Phase 3 — Visits (`visits`)

- [x] Record a visit: professional, service items (price copied at the time), optional customer,
      payment method (`CASH`, `CARD`, `BANK_TRANSFER`, `MULTICAIXA_EXPRESS`), date/time.
- [x] Void a visit (with reason, audited); visits are never deleted.
- [x] List with filters (period, professional); `PROFESSIONAL` sees only their own.
- [x] Current-month summary per professional (total billed and estimated 40% share).
- [x] Block creating/changing visits in `CLOSED` periods.

**Acceptance:** tests for total calculation, voiding and the closed-period lock.

## Phase 4 — Expenses and envelopes (`expenses`)

- [x] Record an expense: category, amount, date, description, envelope (defaults to the category's).
- [x] Upload the receipt to MinIO (one bucket prefix per tenant), store `receipt_key`;
      download through a temporary pre-signed URL.
- [x] Recurring expenses (e.g. rent): model + scheduled job that creates the expense on the 1st of each month,
      idempotent.
- [x] `envelope_movement` and a balance endpoint per envelope (opening balance, ins, outs, current balance).
- [x] Block changes in `CLOSED` periods.

**Acceptance:** tests for recurrence (running the job twice creates no duplicates) and envelope balances.

## Phase 5 — Monthly closing (`closing`) — the core of the product

- [ ] Pure `SplitCalculator` (no Spring, no database): takes revenue per professional, rules and advances,
      returns the closing lines. Full unit-test coverage.
- [ ] Required tests: the example in `CLAUDE.md`; a month with no revenue; rounding with amounts that do not
      divide evenly (lines add up to revenue); a partner who is also a professional; an advance larger than the share.
- [ ] `MonthlyClosingService`: calculate/recalculate (`OPEN`), submit (`PENDING_APPROVAL`), approve per
      `PARTNER`, close once every partner has approved. Writes `closing_line`, `rules_snapshot`, envelope movements.
- [ ] Recalculating never duplicates lines or movements.
- [ ] Endpoints and a per-person statement (what each partner and professional receives in the month).

**Acceptance:** the tests above pass; an integration test closes a month end to end with seed data.

## Phase 6 — Frontend

- [ ] Keycloak login (Auth.js or an OIDC client with PKCE); the token is sent on `fetch` calls from server actions.
- [ ] Layout with a menu per role.
- [ ] `CASHIER`/`MANAGER`: record a visit (quick, phone-first screen), today's list.
- [ ] `MANAGER`: master data (partners, professionals, services, categories), expenses with receipt photo.
- [ ] `PARTNER`: month dashboard (revenue, split, envelope balances, alerts), closing approval.
- [ ] `PROFESSIONAL`: my visits and my amount for the month.
- [ ] Amounts always in Kz with thousands separators (`Intl.NumberFormat('pt-AO')`).
- [ ] Basic PWA (manifest + icons) so it can be installed on a phone.

**Acceptance:** full manual flow with the test users: record visits and expenses, calculate, approve and
close the month.

## Phase 7 — Packaging

- [ ] `backend/Dockerfile` (multi-stage, JRE 17 image) and `frontend/Dockerfile` (multi-stage, standalone output).
- [ ] Enable the `api` and `web` services in `docker-compose.yml`; variables in `.env` (`.env.example` in the repo).
- [ ] PostgreSQL backup script (daily `pg_dump`).

**Acceptance:** `docker compose up -d --build` brings up the whole stack and the Phase 6 flow works.

---

## Open decisions (use the default until answered)

| Question | Default |
| --- | --- |
| Professionals' 40%: per individual production or a shared pool? | Per individual production |
| Expenses above 15%: who covers the gap? | Negative envelope balance carries over + alert |
| Does a partner also work as a professional? | Supported: gets both lines |
| Monthly rent amount | Configurable recurring expense; alert when the `RENT` envelope goes negative |
| Can professionals see total revenue? | No, only their own amounts |

## Out of MVP scope (do not build yet)

Daily cash register, materials stock, product sales, online booking, WhatsApp/SMS notifications,
AGT invoicing, SaaS plans and billing, multiple branches.
