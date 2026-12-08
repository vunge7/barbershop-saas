package ao.barbershop.company;

import ao.barbershop.company.infra.IdentityAdmin.IdentityUser;
import ao.barbershop.shared.audit.AuditLog;
import ao.barbershop.shared.audit.AuditService;
import ao.barbershop.shared.security.Role;
import ao.barbershop.shared.tenant.TenantContext;
import ao.barbershop.support.ApiTest;
import ao.barbershop.support.InMemoryIdentityAdmin;
import ao.barbershop.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class UsersIT extends ApiTest {

    @Autowired
    InMemoryIdentityAdmin identity;
    @Autowired
    AuditService auditService;

    UUID tenant;
    String partnerSub;
    String cashierSub;
    String otherPartnerSub;
    RequestPostProcessor partner;
    RequestPostProcessor manager;
    RequestPostProcessor cashier;
    UUID partnerId;
    UUID managerId;
    UUID cashierId;
    UUID otherPartnerId;

    @BeforeEach
    void setUp() throws Exception {
        tenant = newTenant();
        partnerSub = UUID.randomUUID().toString();
        cashierSub = UUID.randomUUID().toString();
        otherPartnerSub = UUID.randomUUID().toString();
        partner = TestUsers.user(tenant, partnerSub, "PARTNER");
        manager = TestUsers.user(tenant, UUID.randomUUID().toString(), "MANAGER");
        cashier = TestUsers.user(tenant, cashierSub, "CASHIER");
        partnerId = provision(partner);
        managerId = provision(manager);
        cashierId = provision(cashier);
        otherPartnerId = provision(TestUsers.user(tenant, otherPartnerSub, "PARTNER"));
    }

    private static String body(String name, String email, String phone, boolean active, String... roles) {
        String roleList = String.join(",", List.of(roles).stream().map(r -> "\"" + r + "\"").toList());
        return "{\"name\":\"" + name + "\",\"email\":" + (email == null ? "null" : "\"" + email + "\"")
                + ",\"phone\":" + (phone == null ? "null" : "\"" + phone + "\"")
                + ",\"active\":" + active + ",\"roles\":[" + roleList + "]}";
    }

    @Test
    void partnerUpdatesUserHereAndInKeycloakWithAudit() throws Exception {
        putJson("/api/v1/users/" + cashierId, partner,
                body("Carla Domingos", "carla@teste.ao", "923000111", true, "CASHIER", "MANAGER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Carla Domingos"))
                .andExpect(jsonPath("$.email").value("carla@teste.ao"))
                .andExpect(jsonPath("$.phone").value("923000111"))
                .andExpect(jsonPath("$.roles.length()").value(2));

        assertThat(identity.updates.get(cashierSub)).isEqualTo(new IdentityUser("Carla Domingos", "carla@teste.ao",
                true, Set.of(Role.CASHIER, Role.MANAGER)));
        List<AuditLog> history = TenantContext.callAs(tenant, () -> auditService.history("app_user", cashierId));
        assertThat(history).singleElement().satisfies(entry -> {
            assertThat(entry.getBefore()).doesNotContain("Carla Domingos");
            assertThat(entry.getAfter()).contains("Carla Domingos", "MANAGER");
        });
    }

    @Test
    void tokenIssuedBeforeTheEditDoesNotRevertIt() throws Exception {
        Instant beforeEdit = Instant.now().minusSeconds(60);
        putJson("/api/v1/users/" + cashierId, partner, body("Nome Novo", null, null, true, "CASHIER", "MANAGER"))
                .andExpect(status().isOk());

        // O utilizador continua a usar o token antigo (nome e papéis antigos) até este expirar
        getJson("/api/v1/me", TestUsers.issuedAt(tenant, cashierSub, "Nome Antigo", beforeEdit, "CASHIER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Nome Novo"));
        getJson("/api/v1/users", partner)
                .andExpect(jsonPath("$[?(@.id=='" + cashierId + "')].name").value("Nome Novo"))
                .andExpect(jsonPath("$[?(@.id=='" + cashierId + "')].roles.length()").value(2));

        // Um token emitido depois (ex.: alteração feita na consola do Keycloak) volta a sincronizar
        getJson("/api/v1/me", TestUsers.issuedAt(tenant, cashierSub, "Nome do Keycloak",
                Instant.now().plusSeconds(1), "CASHIER"))
                .andExpect(jsonPath("$.name").value("Nome do Keycloak"));
    }

    @Test
    void partnerCanPromoteToPartnerAndDeactivate() throws Exception {
        putJson("/api/v1/users/" + cashierId, partner, body("Caixa", null, null, false, "PARTNER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.roles[0]").value("PARTNER"));
        assertThat(identity.updates.get(cashierSub).enabled()).isFalse();

        // O utilizador desactivado deixa de ter acesso à API
        getJson("/api/v1/me", cashier).andExpect(status().isForbidden());
    }

    @Test
    void managerUpdatesNonPartnerUsers() throws Exception {
        putJson("/api/v1/users/" + cashierId, manager, body("Caixa Nova", null, null, true, "CASHIER", "PROFESSIONAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Caixa Nova"));
    }

    @Test
    void managerCannotTouchPartnersNorGrantPartnerRole() throws Exception {
        putJson("/api/v1/users/" + otherPartnerId, manager, body("Sócio", null, null, true, "PARTNER"))
                .andExpect(status().isForbidden());
        putJson("/api/v1/users/" + otherPartnerId, manager, body("Sócio", null, null, true, "CASHIER"))
                .andExpect(status().isForbidden());
        putJson("/api/v1/users/" + cashierId, manager, body("Caixa", null, null, true, "PARTNER"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Só um sócio pode alterar utilizadores com o papel de sócio."));
        assertThat(identity.updates).doesNotContainKeys(otherPartnerSub, cashierSub);
    }

    @Test
    void nobodyChangesOwnRolesOrDeactivatesSelf() throws Exception {
        putJson("/api/v1/users/" + partnerId, partner, body("Eu", null, null, true, "PARTNER", "MANAGER"))
                .andExpect(status().isUnprocessableEntity());
        putJson("/api/v1/users/" + partnerId, partner, body("Eu", null, null, false, "PARTNER"))
                .andExpect(status().isUnprocessableEntity());
        // O próprio nome e contactos pode alterar
        putJson("/api/v1/users/" + partnerId, partner, body("Eu Mesmo", null, "923111222", true, "PARTNER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Eu Mesmo"));
    }

    @Test
    void cashierAndProfessionalCannotUpdateUsers() throws Exception {
        putJson("/api/v1/users/" + cashierId, cashier, body("Caixa", null, null, true, "CASHIER"))
                .andExpect(status().isForbidden());
        putJson("/api/v1/users/" + cashierId, TestUsers.user(tenant, UUID.randomUUID().toString(), "PROFESSIONAL"),
                body("Caixa", null, null, true, "CASHIER"))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidDataIsRejected() throws Exception {
        putJson("/api/v1/users/" + cashierId, partner, body("Caixa", null, null, true))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.roles").exists());
        putJson("/api/v1/users/" + cashierId, partner, body(" ", "não-é-email", null, true, "CASHIER"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.email").exists());
    }

    @Test
    void keycloakFailureRollsBackLocalChanges() throws Exception {
        identity.failFor = cashierSub;
        try {
            putJson("/api/v1/users/" + cashierId, partner, body("Não Grava", null, null, true, "MANAGER"))
                    .andExpect(status().isBadGateway());
        } finally {
            identity.failFor = null;
        }
        List<String> roles = read(getJson("/api/v1/users", partner), "$[?(@.id=='" + cashierId + "')].roles[*]");
        assertThat(roles).containsExactly("CASHIER");
        assertThat(TenantContext.callAs(tenant, () -> auditService.history("app_user", cashierId))).isEmpty();
    }

    @Test
    void tenantCannotUpdateAnotherTenantsUsers() throws Exception {
        putJson("/api/v1/users/" + cashierId, TestUsers.partnerB(), body("Intruso", null, null, true, "CASHIER"))
                .andExpect(status().isNotFound());
        assertThat(identity.updates).doesNotContainKey(cashierSub);
    }
}
