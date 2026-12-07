package ao.barbershop.closing.infra;

import ao.barbershop.closing.domain.Advance;
import ao.barbershop.shared.persistence.TenantRepository;

import java.time.LocalDate;
import java.util.List;

public interface AdvanceRepository extends TenantRepository<Advance> {

    List<Advance> findByAdvanceDateBetweenOrderByAdvanceDateAsc(LocalDate from, LocalDate to);
}
