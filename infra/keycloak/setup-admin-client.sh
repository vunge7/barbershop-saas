#!/bin/bash
# Cria o cliente "barbershop-admin" (service account com que a API altera utilizadores e papéis) num realm
# que já existia antes de o cliente entrar no realm-barbershop.json (o import é ignorado se o realm existir).
# É idempotente: pode correr-se várias vezes.
# Uso: docker compose exec keycloak bash /opt/keycloak/data/import/setup-admin-client.sh
set -euo pipefail

KCADM=/opt/keycloak/bin/kcadm.sh
REALM=barbershop
SECRET="${KEYCLOAK_ADMIN_CLIENT_SECRET:-barbershop-admin-dev}"

"$KCADM" config credentials --server http://localhost:8080 --realm master \
  --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"

CLIENT_ID=$("$KCADM" get clients -r "$REALM" -q clientId=barbershop-admin --fields id --format csv --noquotes)
if [ -z "$CLIENT_ID" ]; then
  "$KCADM" create clients -r "$REALM" \
    -s clientId=barbershop-admin -s 'name=Barbershop API (gestão de utilizadores)' -s enabled=true \
    -s publicClient=false -s clientAuthenticatorType=client-secret -s "secret=$SECRET" \
    -s serviceAccountsEnabled=true -s standardFlowEnabled=false -s directAccessGrantsEnabled=false
  echo "Cliente barbershop-admin criado."
else
  # Mantém o segredo alinhado com KEYCLOAK_ADMIN_CLIENT_SECRET
  "$KCADM" update "clients/$CLIENT_ID" -r "$REALM" -s "secret=$SECRET"
  echo "Cliente barbershop-admin já existia: segredo actualizado."
fi

"$KCADM" add-roles -r "$REALM" --uusername service-account-barbershop-admin \
  --cclientid realm-management --rolename view-users --rolename manage-users
echo "Papéis view-users e manage-users atribuídos."
