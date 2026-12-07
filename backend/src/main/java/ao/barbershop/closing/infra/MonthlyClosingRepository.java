package ao.barbershop.closing.infra;

import ao.barbershop.closing.domain.ClosingStatus;
import ao.barbershop.closing.domain.MonthlyClosing;
import ao.barbershop.shared.persistence.TenantRepository;

import java.time.YearMonth;
import java.util.List;
import java.util.Optional;

public interface MonthlyClosingRepository extends TenantRepository<MonthlyClosing> {

    Optional<MonthlyClosing> findByPeriod(YearMonth period);

    boolean existsByPeriodAndStatus(YearMonth period, ClosingStatus status);

    List<MonthlyClosing> findAllByOrderByPeriodDesc();

    Optional<MonthlyClosing> findFirstByStatusOrderByPeriodDesc(ClosingStatus status);
}
