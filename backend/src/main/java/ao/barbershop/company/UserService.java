package ao.barbershop.company;

import ao.barbershop.company.domain.AppUser;
import ao.barbershop.company.domain.Tenant;
import ao.barbershop.company.infra.AppUserRepository;
import ao.barbershop.company.infra.TenantJpaRepository;
import ao.barbershop.shared.error.NotFoundException;
import ao.barbershop.shared.tenant.TenantContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Serviço público do módulo company: utilizadores e tenants. */
@Service
@Transactional(readOnly = true)
public class UserService {

    private final AppUserRepository users;
    private final TenantJpaRepository tenants;

    public UserService(AppUserRepository users, TenantJpaRepository tenants) {
        this.users = users;
        this.tenants = tenants;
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

    public Tenant currentTenant() {
        return tenants.findById(TenantContext.require())
                .orElseThrow(() -> new NotFoundException("Empresa não encontrada."));
    }

    /** Ids dos tenants activos (para tarefas agendadas, que correm sem pedido). */
    public List<UUID> activeTenantIds() {
        return tenants.findByStatus("ACTIVE").stream().map(Tenant::getId).toList();
    }

    static UserSummary toSummary(AppUser user) {
        return new UserSummary(user.getId(), user.getName(), user.getEmail(), user.getPhone(), user.isActive(),
                user.getRoles());
    }
}
