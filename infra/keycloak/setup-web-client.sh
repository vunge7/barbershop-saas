#!/bin/bash
# Aponta o cliente "barbershop-web" para o URL público da app (APP_URL): redirects do login e do logout.
# O realm importado só conhece http://localhost:3000; correr depois do primeiro arranque num servidor.
# É idempotente: pode correr-se várias vezes.
# Uso: docker compose exec keycloak bash /opt/keycloak/data/import/setup-web-client.sh
set -euo pipefail

KCADM=/opt/keycloak/bin/kcadm.sh
REALM=barbershop
: "${APP_URL:?defina APP_URL (ex.: https://app.exemplo.ao)}"

"$KCADM" config credentials --server http://localhost:8080 --realm master \
  --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"

CLIENT_ID=$("$KCADM" get clients -r "$REALM" -q clientId=barbershop-web --fields id --format csv --noquotes)
"$KCADM" update "clients/$CLIENT_ID" -r "$REALM" \
  -s "rootUrl=$APP_URL" \
  -s "redirectUris=[\"$APP_URL/*\",\"http://localhost:3000/*\"]" \
  -s "attributes.\"post.logout.redirect.uris\"=$APP_URL/*##http://localhost:3000/*"
echo "Cliente barbershop-web aponta para $APP_URL."
