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
   docker compose up -d postgres keycloak minio
   ```
   Keycloak imports the `barbershop` realm from `infra/keycloak/realm-barbershop.json` on first start
   (admin console: http://localhost:8180, `admin` / `admin`). The realm includes the `barbershop-admin`
   client, a service account the API uses to edit users and roles. If your realm was imported before
   that client existed, create it with:
   ```bash
   docker compose exec keycloak bash /opt/keycloak/data/import/setup-admin-client.sh
   ```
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

## Running the whole stack in Docker

```bash
cp .env.example .env        # optional: without .env the development defaults apply
docker compose up -d --build
```

| Service | URL | Notes |
| --- | --- | --- |
| `web` | http://localhost:3000 | Next.js standalone server |
| `api` | http://localhost:8080 | Spring Boot; profile `dev` loads the test tenants (set `SPRING_PROFILES_ACTIVE=prod` to start empty) |
| `keycloak` | http://localhost:8180 | Realm `barbershop` imported on first start |
| `minio` | http://localhost:9001 | Console; receipts in bucket `barbershop` |
| `postgres` | localhost:5432 | |
| `backup` | — | Daily `pg_dump` into `./backups` |

The browser reaches Keycloak and MinIO through their public URLs (`KEYCLOAK_PUBLIC_URL`, `STORAGE_PUBLIC_URL`), while
the API and the web server use the internal Docker network; tokens keep the public issuer. If `APP_URL` changes,
add the new redirect URI to the `barbershop-web` client in Keycloak.

### Production on a VPS with Dokploy

`docker-compose.prod.yml` puts the stack behind Dokploy's Traefik (HTTPS with Let's Encrypt) and publishes no
host ports. Only `web` (`APP_HOST`), `keycloak` (`AUTH_HOST`) and the MinIO S3 API (`FILES_HOST`) are routed.

```bash
# on the server, in the project folder, with a .env holding strong passwords, https:// URLs and *_HOST names
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
# first start only: point the barbershop-web client at APP_URL and align the admin client secret
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec keycloak bash /opt/keycloak/data/import/setup-web-client.sh
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec keycloak bash /opt/keycloak/data/import/setup-admin-client.sh
```

### Backups

The `backup` service runs `infra/backup/pg-backup.sh` and writes `./backups/barbearia-YYYYMMDD-HHMMSS.dump` every
day at `BACKUP_TIME` in `TZ` (default 02:00, Africa/Luanda), keeping `BACKUP_RETENTION_DAYS` days (default 14).

```bash
docker compose run --rm backup once                          # backup now
docker compose run --rm --entrypoint pg_restore backup \
  --clean --if-exists -d barbearia /backups/<file>.dump       # restore
```

Copy `./backups` off the server regularly: a backup on the same disk does not survive a disk failure.
