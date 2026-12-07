# Barbershop SaaS

Multi-tenant SaaS to run a barbershop and beauty salon: professionals, service visits, expenses and the automatic
monthly split of revenue between professionals, partners, expenses and rent.

- Agent instructions and business rules: [`CLAUDE.md`](CLAUDE.md)
- Execution plan: [`docs/MVP-PLAN.md`](docs/MVP-PLAN.md)

## Requirements

Docker (with Compose), Java 17+ and Node.js 20+.

## Getting started

1. **Start the infrastructure** (PostgreSQL, Keycloak, MinIO):
   ```bash
   docker compose up -d
   ```
   Keycloak imports the `barbershop` realm from `infra/keycloak/realm-barbershop.json` on first start
   (admin console: http://localhost:8180, `admin` / `admin`).
2. **Start the API** (profile `dev`, migrations and test data applied by Flyway):
   ```bash
   cd backend && ./mvnw spring-boot:run
   ```
   Check http://localhost:8080/actuator/health → `{"status":"UP"}`.
3. **Start the web app**:
   ```bash
   cd frontend && npm install && npm run dev
   ```
   Open http://localhost:3000. The defaults point at the local stack; override them with environment variables
   if needed:

   | Variable | Default | Purpose |
   | --- | --- | --- |
   | `API_URL` | `http://localhost:8080` | API as seen by the Next.js server |
   | `APP_URL` | `http://localhost:3000` | Public URL of the web app (OIDC redirects) |
   | `KEYCLOAK_ISSUER` | `http://localhost:8180/realms/barbershop` | Issuer as seen by the browser |
   | `KEYCLOAK_INTERNAL_ISSUER` | same as `KEYCLOAK_ISSUER` | Issuer as seen by the server (token exchange) |
   | `KEYCLOAK_CLIENT_ID` | `barbershop-web` | Public OIDC client (Authorization Code + PKCE) |

   Login is Authorization Code + PKCE against Keycloak. Tokens live in httpOnly cookies, and `src/proxy.ts`
   renews the access token with the refresh token before it expires.
4. **Log in** with a test user (password `dev123` for all of them):

   | Tenant | Partner | Partner | Manager | Cashier | Professional |
   | --- | --- | --- | --- | --- | --- |
   | Barbearia Estilo | `socio1.a` | `socio2.a` | `gerente.a` | `caixa.a` | `barbeiro.a` |
   | Salão Beleza Kianda | `socio1.b` | `socio2.b` | `gerente.b` | `caixa.b` | `cabeleireira.b` |

5. **Run the tests** (Docker must be running for Testcontainers):
   ```bash
   cd backend && ./mvnw verify
   cd frontend && npm run lint && npm run build
   ```

To call the API from the command line during development, get a token with the password grant
(enabled on the `barbershop-web` client for development only):

```bash
curl -s -d grant_type=password -d client_id=barbershop-web -d username=gerente.a -d password=dev123 \
  http://localhost:8180/realms/barbershop/protocol/openid-connect/token
```
