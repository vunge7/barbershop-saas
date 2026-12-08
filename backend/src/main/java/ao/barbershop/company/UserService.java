package ao.barbershop.company;

import ao.barbershop.company.domain.AppUser;
import ao.barbershop.company.domain.Tenant;
import ao.barbershop.company.infra.AppUserRepository;
import ao.barbershop.company.infra.IdentityAdmin;
import ao.barbershop.company.infra.IdentityAdmin.IdentityUser;
import ao.barbershop.company.infra.TenantJpaRepository;
import ao.barbershop.shared.audit.AuditAction;
import ao.barbershop.shared.audit.AuditService;
import ao.barbershop.shared.error.BusinessRuleException;
import ao.barbershop.shared.error.ForbiddenException;
import ao.barbershop.shared.error.NotFoundException;
import ao.barbershop.shared.security.CurrentRoles;
import ao.barbershop.shared.security.Role;
import ao.barbershop.shared.tenant.TenantContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Serviço público do módulo company: utilizadores e tenants. */
@Service
@Transactional(readOnly = true)
public class UserService {

    public record UserData(String name, String email, String phone, boolean active, Set<Role> roles) {
    }

    private static final String AUDIT_ENTITY = "app_user";

    private final AppUserRepository users;
    private final TenantJpaRepository tenants;
    private final CurrentUserService currentUser;
    private final IdentityAdmin identity;
    private final AuditService audit;
    private final Clock clock;

    public UserService(AppUserRepository users, TenantJpaRepository tenants, CurrentUserService currentUser,
                       IdentityAdmin identity, AuditService audit, Clock clock) {
        this.users = users;
        this.tenants = tenants;
        this.currentUser = currentUser;
        this.identity = identity;
        this.audit = audit;
        this.clock = clock;
    }

    public Optional<UserSummary> find(UUID userId) {
        return users.findById(userId).map(UserService::toSummary);
    }

    public UserSummary get(UUID userId) {
        return find(userId).orElseThrow(() -> new NotFoundException("Utilizador não encontrado."));
    }

    public List<UserSummary> list() {
        return users.findAllByOrderByNameAsc().stream().map(UserService::toSummary).toList();
    }

    /**
     * Altera o utilizador aqui e no Keycloak. Se o Keycloak falhar, a transacção é desfeita e nada muda.
     * Os papéis novos só entram no token do utilizador quando este o renovar (ou voltar a entrar).
     */
    @Transactional
    public UserSummary update(UUID id, UserData data) {
        AppUser user = users.findById(id).orElseThrow(() -> new NotFoundException("Utilizador não encontrado."));
        checkCanUpdate(user, data);
        UserSummary before = toSummary(user);
        user.update(data.name().trim(), blankToNull(data.email()), blankToNull(data.phone()), data.active(),
                data.roles(), clock.instant());
        UserSummary after = toSummary(user);
        audit.record(AUDIT_ENTITY, id, AuditAction.UPDATE, before, after);
        identity.updateUser(user.getAuthId(), user.getTenantId(),
                new IdentityUser(after.name(), after.email(), after.active(), after.roles()));
        return after;
    }

    public Tenant currentTenant() {
        return tenants.findById(TenantContext.require())
                .orElseThrow(() -> new NotFoundException("Empresa não encontrada."));
    }

    /** Ids dos tenants activos (para tarefas agendadas, que correm sem pedido). */
    public List<UUID> activeTenantIds() {
        return tenants.findByStatus("ACTIVE").stream().map(Tenant::getId).toList();
    }

    private void checkCanUpdate(AppUser user, UserData data) {
        // O gerente não mexe em sócios nem promove ninguém a sócio
        boolean involvesPartner = user.getRoles().contains(Role.PARTNER) || data.roles().contains(Role.PARTNER);
        if (involvesPartner && !CurrentRoles.hasAny(Role.PARTNER)) {
            throw new ForbiddenException("Só um sócio pode alterar utilizadores com o papel de sócio.");
        }
        // Evita que alguém perca o acesso por engano
        boolean self = user.getId().equals(currentUser.currentId());
        if (self && (!data.active() || !data.roles().equals(user.getRoles()))) {
            throw new BusinessRuleException("Não pode alterar os seus próprios papéis nem desactivar o seu utilizador.");
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    static UserSummary toSummary(AppUser user) {
        return new UserSummary(user.getId(), user.getName(), user.getEmail(), user.getPhone(), user.isActive(),
                user.getRoles());
    }
}
