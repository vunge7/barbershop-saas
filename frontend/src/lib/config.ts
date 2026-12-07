// Configuração lida das variáveis de ambiente (só no servidor)

/** URL da API Spring Boot, vista pelo servidor Next.js */
export const API_URL = process.env.API_URL ?? "http://localhost:8080";

/** URL pública da aplicação web (para os redirects do OIDC) */
export const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

/** Emissor Keycloak visto pelo browser (login/logout) */
export const KEYCLOAK_ISSUER = process.env.KEYCLOAK_ISSUER ?? "http://localhost:8180/realms/barbershop";

/** Emissor Keycloak visto pelo servidor (troca de código e refresh); em Docker é a rede interna */
export const KEYCLOAK_INTERNAL_ISSUER = process.env.KEYCLOAK_INTERNAL_ISSUER ?? KEYCLOAK_ISSUER;

export const KEYCLOAK_CLIENT_ID = process.env.KEYCLOAK_CLIENT_ID ?? "barbershop-web";

export const SECURE_COOKIES = APP_URL.startsWith("https://");
