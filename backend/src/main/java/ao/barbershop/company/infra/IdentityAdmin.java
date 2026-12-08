package ao.barbershop.company.infra;

import ao.barbershop.shared.security.Role;

import java.util.Set;
import java.util.UUID;

/**
 * Gestão dos utilizadores no fornecedor de identidade (Keycloak), que é a fonte de verdade do nome,
 * email e papéis: o app_user é sincronizado a partir do token em cada pedido.
 */
public interface IdentityAdmin {

    record IdentityUser(String name, String email, boolean enabled, Set<Role> roles) {
    }

    /** Actualiza o utilizador com este auth_id; falha se não pertencer ao tenant indicado. */
    void updateUser(String authId, UUID tenantId, IdentityUser user);
}
