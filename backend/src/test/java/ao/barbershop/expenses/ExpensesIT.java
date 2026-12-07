package ao.barbershop.expenses;

import ao.barbershop.shared.audit.AuditAction;
import ao.barbershop.shared.audit.AuditLog;
import ao.barbershop.shared.audit.AuditService;
import ao.barbershop.shared.tenant.TenantContext;
import ao.barbershop.support.ApiTest;
import ao.barbershop.support.InMemoryReceiptStorage;
import ao.barbershop.support.TenantFixture;
import ao.barbershop.support.TestPeriodLock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;

import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

import static ao.barbershop.support.TestUsers.managerA;
import static ao.barbershop.support.TestUsers.managerB;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExpensesIT extends ApiTest {

    @Autowired
    TestPeriodLock periodLock;
    @Autowired
    InMemoryReceiptStorage storage;
    @Autowired
    AuditService auditService;

    TenantFixture f;

    @BeforeEach
    void setUp() throws Exception {
        f = fixture();
    }

    private String expense(String categoryId, String amount, String date, String envelope) {
        return """
                {"categoryId":"%s","description":"Despesa de teste","amount":"%s","expenseDate":"%s"%s}"""
                .formatted(categoryId, amount, date, envelope == null ? "" : ",\"envelope\":\"" + envelope + "\"");
    }

    private String create(String body) throws Exception {
        return read(postJson("/api/v1/expenses", f.manager(), body).andExpect(status().isCreated()), "$.id");
    }

    private void credit(String envelope, String amount, String date) {
        jdbc.update("""
                insert into envelope_movement (id, tenant_id, envelope, type, amount, movement_date, reference_type, reference_id)
                values (?, ?, ?, 'IN', ?::numeric, ?::date, 'ADJUSTMENT', ?)""",
                UUID.randomUUID(), f.tenantId(), envelope, amount, date, UUID.randomUUID());
    }

    @Test
    void envelopeDefaultsToTheCategoryAndCanBeOverridden() throws Exception {
        postJson("/api/v1/expenses", f.manager(), expense(f.rentCategoryId(), "60000", "2026-03-01", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.envelope").value("RENT"))
                .andExpect(jsonPath("$.amount").value("60000.00"))
                .andExpect(jsonPath("$.categoryName").value("Renda"));
        postJson("/api/v1/expenses", f.manager(), expense(f.rentCategoryId(), "100", "2026-03-02", "EXPENSES"))
                .andExpect(jsonPath("$.envelope").value("EXPENSES"));
        postJson("/api/v1/expenses", f.manager(), expense(f.rentCategoryId(), "0", "2026-03-02", null))
                .andExpect(status().isBadRequest());
    }

    @Test
    void envelopeBalanceHasOpeningInsOutsAndCurrentBalance() throws Exception {
        credit("EXPENSES", "50000.00", "2026-04-30");       // mês anterior
        create(expense(f.productsCategoryId(), "20000", "2026-04-10", null));
        credit("EXPENSES", "30000.00", "2026-05-31");       // entrada no mês
        create(expense(f.productsCategoryId(), "12500.50", "2026-05-05", null));
        String toMove = create(expense(f.productsCategoryId(), "1000", "2026-05-06", null));
        create(expense(f.rentCategoryId(), "60000", "2026-05-01", null));
        create(expense(f.productsCategoryId(), "999", "2026-06-01", null)); // mês seguinte: não conta

        getJson("/api/v1/envelopes?period=2026-05", f.partner1())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].envelope").value("EXPENSES"))
                .andExpect(jsonPath("$[0].openingBalance").value("30000.00"))
                .andExpect(jsonPath("$[0].ins").value("30000.00"))
                .andExpect(jsonPath("$[0].outs").value("13500.50"))
                .andExpect(jsonPath("$[0].balance").value("46499.50"))
                .andExpect(jsonPath("$[0].negative").value(false))
                .andExpect(jsonPath("$[1].envelope").value("RENT"))
                .andExpect(jsonPath("$[1].openingBalance").value("0.00"))
                .andExpect(jsonPath("$[1].outs").value("60000.00"))
                .andExpect(jsonPath("$[1].balance").value("-60000.00"))
                .andExpect(jsonPath("$[1].negative").value(true));

        // Alterar o envelope de uma despesa move a saída; apagar remove-a
        putJson("/api/v1/expenses/" + toMove, f.manager(), expense(f.productsCategoryId(), "1000", "2026-05-06", "RENT"))
                .andExpect(status().isOk());
        getJson("/api/v1/envelopes?period=2026-05", f.manager())
                .andExpect(jsonPath("$[0].outs").value("12500.50"))
                .andExpect(jsonPath("$[1].outs").value("61000.00"));
        deleteJson("/api/v1/expenses/" + toMove, f.manager()).andExpect(status().isNoContent());
        getJson("/api/v1/envelopes?period=2026-05", f.manager()).andExpect(jsonPath("$[1].outs").value("60000.00"));

        List<AuditLog> history = TenantContext.callAs(f.tenantId(),
                () -> auditService.history("Expense", UUID.fromString(toMove)));
        assertThat(history).extracting(AuditLog::getAction)
                .containsExactly(AuditAction.CREATE, AuditAction.UPDATE, AuditAction.DELETE);
    }

    @Test
    void closedPeriodBlocksExpenseChanges() throws Exception {
        String id = create(expense(f.productsCategoryId(), "500", "2026-07-15", null));
        periodLock.close(f.tenantId(), YearMonth.of(2026, 7));

        postJson("/api/v1/expenses", f.manager(), expense(f.productsCategoryId(), "500", "2026-07-16", null))
                .andExpect(status().isUnprocessableEntity());
        putJson("/api/v1/expenses/" + id, f.manager(), expense(f.productsCategoryId(), "600", "2026-07-15", null))
                .andExpect(status().isUnprocessableEntity());
        putJson("/api/v1/expenses/" + id, f.manager(), expense(f.productsCategoryId(), "500", "2026-08-01", null))
                .andExpect(status().isUnprocessableEntity());
        deleteJson("/api/v1/expenses/" + id, f.manager()).andExpect(status().isUnprocessableEntity());
    }

    @Test
    void receiptIsStoredUnderTheTenantPrefixAndServedWithAPresignedUrl() throws Exception {
        String id = create(expense(f.productsCategoryId(), "500", "2026-03-20", null));
        getJson("/api/v1/expenses/" + id + "/receipt", f.manager()).andExpect(status().isNotFound());

        mvc.perform(multipart("/api/v1/expenses/" + id + "/receipt")
                        .file(new MockMultipartFile("file", "factura água.jpg", "image/jpeg", new byte[]{1, 2, 3}))
                        .with(f.manager()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasReceipt").value(true));
        assertThat(storage.objects.keySet())
                .anySatisfy(key -> assertThat(key).startsWith(f.tenantId() + "/receipts/" + id + "/").endsWith("factura_agua.jpg"));

        getJson("/api/v1/expenses/" + id + "/receipt", f.manager())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", startsWith("http://storage.test/" + f.tenantId())))
                .andExpect(jsonPath("$.expiresInSeconds").value(300));

        mvc.perform(multipart("/api/v1/expenses/" + id + "/receipt")
                        .file(new MockMultipartFile("file", "virus.exe", "application/octet-stream", new byte[]{1}))
                        .with(f.manager()))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void recurringExpenseJobIsIdempotent() throws Exception {
        String recurringId = read(postJson("/api/v1/recurring-expenses", f.manager(), """
                {"categoryId":"%s","description":"Renda da loja","amount":"60000","dayOfMonth":31}"""
                .formatted(f.rentCategoryId()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.envelope").value("RENT")), "$.id");
        postJson("/api/v1/recurring-expenses", f.manager(), """
                {"categoryId":"%s","description":"Internet (suspensa)","amount":"9000","dayOfMonth":5,"active":false}"""
                .formatted(f.productsCategoryId())).andExpect(status().isCreated());

        postJson("/api/v1/recurring-expenses/generate?period=2026-02", f.manager(), "")
                .andExpect(status().isOk()).andExpect(jsonPath("$.created").value(1));
        postJson("/api/v1/recurring-expenses/generate?period=2026-02", f.manager(), "")
                .andExpect(status().isOk()).andExpect(jsonPath("$.created").value(0));

        getJson("/api/v1/expenses?from=2026-02-01&to=2026-02-28", f.manager())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].expenseDate").value("2026-02-28"))
                .andExpect(jsonPath("$[0].recurringExpenseId").value(recurringId))
                .andExpect(jsonPath("$[0].amount").value("60000.00"));
        getJson("/api/v1/envelopes?period=2026-02", f.manager()).andExpect(jsonPath("$[1].outs").value("60000.00"));

        // Mês fechado: não gera nada
        periodLock.close(f.tenantId(), YearMonth.of(2026, 3));
        postJson("/api/v1/recurring-expenses/generate?period=2026-03", f.manager(), "")
                .andExpect(jsonPath("$.created").value(0));
    }

    @Test
    void scheduledJobRunsForEveryTenantWithoutDuplicates(@Autowired RecurringExpenseJob job) throws Exception {
        postJson("/api/v1/recurring-expenses", f.manager(), """
                {"categoryId":"%s","description":"Renda","amount":"1000","dayOfMonth":1}"""
                .formatted(f.rentCategoryId())).andExpect(status().isCreated());
        job.run();
        job.run();
        YearMonth now = YearMonth.now(java.time.ZoneId.of("Africa/Luanda"));
        getJson("/api/v1/expenses?from=" + now.atDay(1) + "&to=" + now.atEndOfMonth(), f.manager())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void onlyPartnerAndManagerAccessExpenses() throws Exception {
        getJson("/api/v1/expenses", f.cashier()).andExpect(status().isForbidden());
        getJson("/api/v1/expenses", f.professionalUser()).andExpect(status().isForbidden());
        getJson("/api/v1/envelopes", f.cashier()).andExpect(status().isForbidden());
        getJson("/api/v1/recurring-expenses", f.cashier()).andExpect(status().isForbidden());
    }

    @Test
    void tenantCannotSeeAnotherTenantsExpenses() throws Exception {
        String expenseOfA = read(postJson("/api/v1/expenses", managerA(),
                expense("a3000000-0000-0000-0000-000000000003", "1234", "2026-01-15", null))
                .andExpect(status().isCreated()), "$.id");
        getJson("/api/v1/expenses/" + expenseOfA, managerB()).andExpect(status().isNotFound());
        getJson("/api/v1/expenses?from=2026-01-01&to=2026-01-31", managerB())
                .andExpect(jsonPath("$[?(@.id == '" + expenseOfA + "')]", hasSize(0)));
        deleteJson("/api/v1/expenses/" + expenseOfA, managerB()).andExpect(status().isNotFound());
        // B não pode usar uma categoria de A
        postJson("/api/v1/expenses", managerB(), expense("a3000000-0000-0000-0000-000000000003", "1", "2026-01-15", null))
                .andExpect(status().isNotFound());
        deleteJson("/api/v1/expenses/" + expenseOfA, managerA()).andExpect(status().isNoContent());
    }
}
