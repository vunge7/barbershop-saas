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
   Open http://localhost:3000.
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
