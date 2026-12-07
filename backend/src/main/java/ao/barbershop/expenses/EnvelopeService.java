package ao.barbershop.expenses;

import ao.barbershop.expenses.domain.EnvelopeMovement;
import ao.barbershop.expenses.domain.MovementType;
import ao.barbershop.expenses.domain.ReferenceType;
import ao.barbershop.expenses.infra.EnvelopeMovementRepository;
import ao.barbershop.shared.money.Money;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Serviço público dos envelopes: saldos e movimentos gerados pelo fecho do mês. */
@Service
@Transactional(readOnly = true)
public class EnvelopeService {

    private final EnvelopeMovementRepository movements;

    public EnvelopeService(EnvelopeMovementRepository movements) {
        this.movements = movements;
    }

    public List<EnvelopeBalance> balances(YearMonth period) {
        Map<Envelope, BigDecimal> before = net(movements.totals(LocalDate.of(1900, 1, 1), period.atDay(1).minusDays(1)));
        Map<Envelope, BigDecimal[]> during = inOut(movements.totals(period.atDay(1), period.atEndOfMonth()));
        return java.util.Arrays.stream(Envelope.values()).map(envelope -> {
            BigDecimal opening = before.getOrDefault(envelope, Money.ZERO);
            BigDecimal[] io = during.getOrDefault(envelope, new BigDecimal[]{Money.ZERO, Money.ZERO});
            BigDecimal balance = opening.add(io[0]).subtract(io[1]);
            return new EnvelopeBalance(envelope, period, opening, io[0], io[1], balance, balance.signum() < 0);
        }).toList();
    }

    /**
     * Substitui os movimentos de um fecho (recalcular nunca duplica): apaga os anteriores desse fecho
     * e grava uma entrada por envelope com o valor indicado.
     */
    @Transactional
    public void replaceClosingMovements(UUID closingId, LocalDate date, Map<Envelope, BigDecimal> amounts) {
        movements.deleteAll(movements.findAllByReferenceTypeAndReferenceId(ReferenceType.CLOSING, closingId));
        movements.flush();
        amounts.forEach((envelope, amount) -> {
            MovementType type = amount.signum() >= 0 ? MovementType.IN : MovementType.OUT;
            movements.save(new EnvelopeMovement(envelope, type, Money.normalize(amount.abs()), date,
                    ReferenceType.CLOSING, closingId));
        });
    }

    // Movimentos das despesas (usado só pelo ExpenseService)
    @Transactional
    void recordExpense(UUID expenseId, Envelope envelope, BigDecimal amount, LocalDate date) {
        movements.findByReferenceTypeAndReferenceId(ReferenceType.EXPENSE, expenseId)
                .ifPresentOrElse(m -> m.update(envelope, amount, date),
                        () -> movements.save(new EnvelopeMovement(envelope, MovementType.OUT, amount, date,
                                ReferenceType.EXPENSE, expenseId)));
    }

    @Transactional
    void removeExpense(UUID expenseId) {
        movements.findByReferenceTypeAndReferenceId(ReferenceType.EXPENSE, expenseId).ifPresent(movements::delete);
    }

    private static Map<Envelope, BigDecimal> net(List<Object[]> rows) {
        Map<Envelope, BigDecimal> result = new EnumMap<>(Envelope.class);
        for (Object[] row : rows) {
            BigDecimal amount = (BigDecimal) row[2];
            BigDecimal signed = row[1] == MovementType.IN ? amount : amount.negate();
            result.merge((Envelope) row[0], Money.normalize(signed), BigDecimal::add);
        }
        return result;
    }

    private static Map<Envelope, BigDecimal[]> inOut(List<Object[]> rows) {
        Map<Envelope, BigDecimal[]> result = new EnumMap<>(Envelope.class);
        for (Object[] row : rows) {
            BigDecimal[] io = result.computeIfAbsent((Envelope) row[0], e -> new BigDecimal[]{Money.ZERO, Money.ZERO});
            int index = row[1] == MovementType.IN ? 0 : 1;
            io[index] = io[index].add(Money.normalize((BigDecimal) row[2]));
        }
        return result;
    }
}
