package ao.barbershop.support;

import ao.barbershop.company.infra.IdentityAdmin;
import ao.barbershop.shared.error.ExternalServiceException;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Substitui o Keycloak nos testes: guarda a última alteração de cada utilizador (por auth_id). */
public class InMemoryIdentityAdmin implements IdentityAdmin {

    public final Map<String, IdentityUser> updates = new ConcurrentHashMap<>();
    /** auth_id para o qual o "Keycloak" falha (simula indisponibilidade). */
    public volatile String failFor;

    @Override
    public void updateUser(String authId, UUID tenantId, IdentityUser user) {
        if (authId.equals(failFor)) {
            throw new ExternalServiceException("Não foi possível actualizar o utilizador no Keycloak. Tente de novo.");
        }
        updates.put(authId, user);
    }
}
