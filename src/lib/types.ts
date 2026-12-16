// Tipos das respostas da API (valores monetários chegam como string decimal)

export type BusinessType = "BARBERSHOP" | "BEAUTY_SALON";
export type Me = {
  id: string;
  name: string;
  email?: string;
  roles: string[];
  tenant: { id: string; name: string; businessType: BusinessType };
};

/** Valor de data-look que liga os tokens de cor e o padrão da aparência (ver globals.css) */
export const lookOf = (businessType: BusinessType) => (businessType === "BEAUTY_SALON" ? "salon" : "barbershop");
export type UserSummary = { id: string; name: string; email?: string; phone?: string; active: boolean; roles: string[] };
export type Partner = { id: string; userId: string; name: string; active: boolean };
export type Professional = {
  id: string;
  name: string;
  specialty?: string;
  payType: string;
  userId?: string;
  active: boolean;
};
export type Service = { id: string; name: string; category?: string; price: string; durationMin?: number; active: boolean };
/** O envelope dos salários só paga os salários do mês: nunca aparece em despesas nem empréstimos */
export type Envelope = "EXPENSES" | "RENT" | "SALARIES";
export type ExpenseEnvelope = Exclude<Envelope, "SALARIES">;
/** SALARIES: na regra, o salário mensal de um profissional; no fecho, sem profissional é a parte da divisão */
export type SplitDestination = "PROFESSIONALS" | "SALARIES" | "PARTNER" | "EXPENSES" | "RENT";
export type ExpenseCategory = { id: string; name: string; type: "FIXED" | "VARIABLE"; defaultEnvelope: ExpenseEnvelope };

export type Visit = {
  id: string;
  visitedAt: string;
  professionalId: string;
  professionalName: string;
  customerId?: string;
  customerName?: string;
  items: { serviceId: string; serviceName: string; price: string }[];
  total: string;
  paymentMethod: string;
  status: "COMPLETED" | "VOIDED";
  voidReason?: string;
  /** Quando e por quem foi anulado (conta no caixa desse dia) */
  voidedAt?: string | null;
  voidedByName?: string | null;
  createdBy?: string | null;
  createdByName?: string | null;
  /** Tem foto do comprovativo do pagamento */
  hasReceipt: boolean;
};

export type VisitSummary = {
  period: string;
  professionalsRate: string;
  /**
   * rate: a percentagem deste profissional (a própria, se tiver contrato; senão a base).
   * salaried: tem salário mensal, sem comissão (rate e estimatedShare a zero)
   */
  rows: {
    professionalId: string;
    professionalName: string;
    visits: number;
    total: string;
    rate?: string;
    estimatedShare: string;
    salaried?: boolean;
  }[];
  total?: string;
};

/** Quanto entrou por método de pagamento entre duas datas (só os métodos usados) */
export type PaymentSummary = {
  from: string;
  to: string;
  rows: { paymentMethod: string; visits: number; total: string }[];
  total: string;
};

export type Expense = {
  id: string;
  categoryId: string;
  categoryName: string;
  description: string;
  amount: string;
  expenseDate: string;
  envelope: ExpenseEnvelope;
  /** Paga em numerário (sai da gaveta do caixa diário) */
  inCash: boolean;
  hasReceipt: boolean;
  recurringExpenseId?: string;
  /** Quem registou; vazio nas despesas geradas pelas recorrentes */
  createdBy?: string | null;
  createdByName?: string | null;
};

export type RecurringExpense = {
  id: string;
  categoryId: string;
  description: string;
  amount: string;
  dayOfMonth: number;
  envelope: ExpenseEnvelope;
  active: boolean;
};

export type EnvelopeBalance = {
  envelope: Envelope;
  period: string;
  openingBalance: string;
  ins: string;
  outs: string;
  balance: string;
  negative: boolean;
};

export type ClosingLine = {
  id?: string;
  destination: SplitDestination;
  partnerId?: string;
  professionalId?: string;
  name: string;
  baseAmount: string;
  percentage: string;
  grossAmount: string;
  advances: string;
  netAmount: string;
  paidAt?: string;
};

export type Closing = {
  id?: string;
  period: string;
  status?: "OPEN" | "PENDING_APPROVAL" | "CLOSED";
  provisional: boolean;
  revenue: string;
  calculatedAt?: string;
  submittedAt?: string;
  closedAt?: string;
  /** Divisão da receita (a soma dos brutos é a receita) */
  lines: ClosingLine[];
  /** Salário de cada profissional assalariado, pago pelo envelope dos salários (fora da divisão) */
  salaries?: ClosingLine[];
  approvals: { partnerId: string; name: string; approvedAt: string }[];
  pendingApprovals: { partnerId: string; name: string }[];
  envelopes: EnvelopeBalance[];
  alerts: string[];
};

/** Adiantamento a um sócio ou profissional, descontado no fecho do mês */
export type Advance = {
  id: string;
  partnerId?: string;
  professionalId?: string;
  name: string;
  amount: string;
  advanceDate: string;
  description?: string;
  inCash: boolean;
};

export type LoanRepayment = {
  id: string;
  loanId: string;
  amount: string;
  repaymentDate: string;
  description?: string;
  inCash: boolean;
};

/** Empréstimo para reforço do caixa: entra num envelope e sai dele em cada reembolso */
export type Loan = {
  id: string;
  partnerId?: string;
  lenderName?: string;
  name: string;
  amount: string;
  loanDate: string;
  envelope: ExpenseEnvelope;
  description?: string;
  inCash: boolean;
  repaid: string;
  outstanding: string;
  status: "OUTSTANDING" | "REPAID";
  repayments: LoanRepayment[];
};

/**
 * Caixa acumulado até ao fim do mês:
 * cash = revenue − expenses − advances − paidToPeople + loans − loanRepayments = envelopes + owedToPeople
 */
export type CashReport = {
  period: string;
  asOf: string;
  revenue: string;
  expenses: string;
  advances: string;
  paidToPeople: string;
  loans: string;
  loanRepayments: string;
  loansOutstanding: string;
  cash: string;
  envelopes: string;
  owedToPeople: string;
};

export type Statement = {
  period: string;
  status?: string;
  provisional: boolean;
  people: { name: string; lines: ClosingLine[]; gross: string; advances: string; net: string }[];
};

export type RuleSet = {
  validFrom?: string;
  validTo?: string;
  /**
   * Fora da soma dos 100%: regra PROFESSIONALS com professionalId (percentagem própria do profissional) e
   * regra SALARIES (salário mensal do profissional, em amount, sem percentagem)
   */
  rules: {
    id: string;
    destination: SplitDestination;
    partnerId?: string;
    partnerName?: string;
    professionalId?: string;
    professionalName?: string;
    percentage: string | null;
    amount?: string | null;
  }[];
};

export type CashDayStatus = "NOT_OPENED" | "OPEN" | "CLOSED";

/**
 * Caixa de um dia: serviços atendidos, entradas por método, produção por profissional, adiantamentos,
 * empréstimos e reembolsos, despesas, anulações e a gaveta:
 * expected = openingFloat + cashRevenue − cashExpenses − cashAdvances + cashLoans − cashRepayments
 */
export type CashDay = {
  date: string;
  status: CashDayStatus;
  session?: {
    openingFloat: string;
    openedByName?: string | null;
    openedAt: string;
    countedCash?: string | null;
    expectedCash?: string | null;
    /** contado − esperado: negativo é quebra, positivo é sobra */
    difference?: string | null;
    closingNotes?: string | null;
    closedByName?: string | null;
    closedAt?: string | null;
  } | null;
  totals: { received: string; advances: string; loans: string; repayments: string; expenses: string; voided: string };
  services: { serviceId: string; serviceName: string; quantity: number; total: string }[];
  visits: Visit[];
  byPaymentMethod: PaymentSummary;
  professionals: { professionalId: string; name: string; visits: number; produced: string; advances: string }[];
  advances: Advance[];
  loans: Loan[];
  repayments: { id: string; loanId: string; lenderName: string; amount: string; description?: string; inCash: boolean }[];
  expenses: Expense[];
  voids: Visit[];
  drawer: {
    openingFloat: string;
    cashRevenue: string;
    cashExpenses: string;
    cashAdvances: string;
    cashLoans: string;
    cashRepayments: string;
    expected: string;
  };
  /** Contagem do último caixa fechado, para sugerir o fundo de troco */
  suggestedFloat: string;
};
