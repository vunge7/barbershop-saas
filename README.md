# Barbershop SaaS — web

Next.js web app for the multi-tenant SaaS that runs a barbershop and beauty salon: professionals, service visits,
expenses and the automatic monthly split of revenue between professionals, partners, expenses and rent.

The API, Keycloak, MinIO, the business rules and the execution plan live in
[`barbershop-service`](https://github.com/vunge7/barbershop-service).

- Agent instructions: [`CLAUDE.md`](CLAUDE.md)

## Requirements

Node.js 20+ and a running backend stack (API, Keycloak, MinIO). Start it from `barbershop-service`, locally with
Docker or on the VPS with `scripts/dev-remote.ps1 -Api`; both expose the same `localhost` ports.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. The defaults point at the local stack; override them with environment variables
(`.env.local`) if needed:

| Variable | Default | Purpose |
| --- | --- | --- |
| `API_URL` | `http://localhost:8080` | API as seen by the Next.js server |
| `APP_URL` | `http://localhost:3000` | Public URL of the web app (OIDC redirects) |
| `KEYCLOAK_ISSUER` | `http://localhost:8180/realms/barbershop` | Issuer as seen by the browser |
| `KEYCLOAK_INTERNAL_ISSUER` | same as `KEYCLOAK_ISSUER` | Issuer as seen by the server (token exchange) |
| `KEYCLOAK_CLIENT_ID` | `barbershop-web` | Public OIDC client (Authorization Code + PKCE) |

Login is Authorization Code + PKCE against Keycloak. Tokens live in httpOnly cookies, and `src/proxy.ts` renews the
access token with the refresh token before it expires. The browser never calls the API: pages and server actions
call it from the server.

Test users (password `dev123`, profile `dev` of the API):

| Tenant | Partner | Partner | Manager | Cashier | Professional |
| --- | --- | --- | --- | --- | --- |
| Barbearia Estilo | `socio1.a` | `socio2.a` | `gerente.a` | `caixa.a` | `barbeiro.a` |
| Salão Beleza Kianda | `socio1.b` | `socio2.b` | `gerente.b` | `caixa.b` | `cabeleireira.b` |

```bash
npm run lint && npm run build
```

## Production on Vercel

The Vercel project deploys `main` to production on every push (other branches get preview deployments). Functions
run in `fra1` (`vercel.json`), close to the VPS that hosts the API.

| Variable (Production) | Value |
| --- | --- |
| `API_URL` | public URL of the API (`https://API_HOST` in `barbershop-service`) |
| `APP_URL` | the production URL of the Vercel project |
| `KEYCLOAK_ISSUER` | `https://AUTH_HOST/realms/barbershop` |
| `KEYCLOAK_CLIENT_ID` | `barbershop-web` |

`KEYCLOAK_INTERNAL_ISSUER` is left unset, so the server also uses the public issuer. When `APP_URL` changes, point
the `barbershop-web` client at it (`infra/keycloak/setup-web-client.sh` in `barbershop-service`); preview URLs are
not registered in Keycloak, so login works only on the production URL.

A Vercel function accepts at most ~4.5 MB per request, so expense receipts are compressed in the browser and files
above 4 MB are refused before upload.
