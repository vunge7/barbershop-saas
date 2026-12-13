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
export type ExpenseCategory = { id: string; name: string; type: "FIXED" | "VARIABLE"; defaultEnvelope: "EXPENSES" | "RENT" };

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
  createdBy?: string | null;
  createdByName?: string | null;
  /** Tem foto do comprovativo do pagamento */
  hasReceipt: boolean;
};

export type VisitSummary = {
  period: string;
  professionalsRate: string;
  /** rate: a percentagem deste profissional (a própria, se tiver contrato; senão a base) */
  rows: { professionalId: string; professionalName: string; visits: number; total: string; rate?: string; estimatedShare: string }[];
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
  envelope: "EXPENSES" | "RENT";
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
  envelope: "EXPENSES" | "RENT";
  active: boolean;
};

export type EnvelopeBalance = {
  envelope: "EXPENSES" | "RENT";
  period: string;
  openingBalance: string;
  ins: string;
  outs: string;
  balance: string;
  negative: boolean;
};

export type ClosingLine = {
  id?: string;
  destination: "PROFESSIONALS" | "PARTNER" | "EXPENSES" | "RENT";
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
  lines: ClosingLine[];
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
};

export type LoanRepayment = { id: string; loanId: string; amount: string; repaymentDate: string; description?: string };

/** Empréstimo para reforço do caixa: entra num envelope e sai dele em cada reembolso */
export type Loan = {
  id: string;
  partnerId?: string;
  lenderName?: string;
  name: string;
  amount: string;
  loanDate: string;
  envelope: "EXPENSES" | "RENT";
  description?: string;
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
  /** Regra PROFESSIONALS com professionalId: percentagem própria do profissional, fora da soma dos 100% */
  rules: {
    id: string;
    destination: string;
    partnerId?: string;
    partnerName?: string;
    professionalId?: string;
    professionalName?: string;
    percentage: string;
  }[];
};
