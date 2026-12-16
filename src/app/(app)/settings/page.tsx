import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, Field, PageHeader, inputClass, pillClass } from "@/components/ui";
import { query } from "@/lib/api";
import { ENVELOPE_LABELS, ROLE_LABELS, currentPeriod, formatDate, formatKz, formatPercent } from "@/lib/format";
import { requireSession } from "@/lib/session";
import { ROLES } from "@/lib/tokens";
import {
  lookOf,
  type BusinessType,
  type ExpenseCategory,
  type Me,
  type Partner,
  type Professional,
  type RecurringExpense,
  type RuleSet,
  type Service,
  type UserSummary,
} from "@/lib/types";
import {
  createCategory,
  createPartner,
  createUser,
  deleteUser,
  generateRecurring,
  saveCompany,
  saveProfessional,
  saveRecurring,
  saveService,
  saveSplitRules,
  saveUser,
  setPartnerActive,
} from "./actions";
import { ProfessionalRates } from "./professional-rates";
import { SplitTotal } from "./split-total";

const TABS = [
  { id: "services", label: "Serviços" },
  { id: "professionals", label: "Profissionais" },
  { id: "partners", label: "Sócios" },
  { id: "users", label: "Utilizadores" },
  { id: "categories", label: "Categorias de despesa" },
  { id: "recurring", label: "Despesas recorrentes" },
  { id: "rules", label: "Regras de divisão" },
  { id: "company", label: "Empresa" },
] as const;

const BUSINESS_TYPES: { value: BusinessType; label: string; description: string }[] = [
  { value: "BARBERSHOP", label: "Barbearia", description: "Laranja e riscas do poste de barbeiro" },
  { value: "BEAUTY_SALON", label: "Salão de beleza", description: "Cor de verniz e ondas de cabelo" },
];

const SPECIALTY_SUGGESTIONS = ["Barbeiro", "Cabeleireira", "Cabeleireiro", "Esteticista", "Manicure", "Pedicure", "Maquilhadora", "Trancista"];

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  await requireSession(["PARTNER", "MANAGER"]);
  const { tab: raw } = await searchParams;
  const tab = TABS.find((t) => t.id === raw)?.id ?? "services";

  return (
    <div>
      <PageHeader title="Cadastros" />
      <nav className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label="Secções">
        {TABS.map((t) => (
          <Link key={t.id} href={`/settings?tab=${t.id}`} aria-current={t.id === tab ? "page" : undefined} className={pillClass(t.id === tab)}>
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "services" && <Services />}
      {tab === "professionals" && <Professionals />}
      {tab === "partners" && <Partners />}
      {tab === "users" && <Users />}
      {tab === "categories" && <Categories />}
      {tab === "recurring" && <Recurring />}
      {tab === "rules" && <Rules />}
      {tab === "company" && <Company />}
    </div>
  );
}

function ActiveToggle({ active }: { active: boolean }) {
  return (
    <>
      <input type="hidden" name="active" value={String(!active)} />
      <SubmitButton variant="ghost" size="sm" pendingText="…">
        {active ? "Desactivar" : "Activar"}
      </SubmitButton>
    </>
  );
}

async function Services() {
  const services = await query<Service[]>("/services");
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Serviços e preços">
        {services.length === 0 ? (
          <EmptyState>Ainda não há serviços.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {services.map((s) => (
              <li key={s.id} className="py-2">
                <ActionForm action={saveService} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="name" value={s.name} />
                  <input type="hidden" name="category" value={s.category ?? ""} />
                  <input type="hidden" name="durationMin" value={s.durationMin ?? ""} />
                  <input type="hidden" name="active" value={String(s.active)} />
                  <span className={clsx("min-w-40 flex-1 font-semibold", !s.active && "opacity-50")}>
                    {s.name} {s.category && <span className="text-xs text-muted">· {s.category}</span>}
                    {!s.active && <Badge>Inactivo</Badge>}
                  </span>
                  <input name="price" defaultValue={s.price} inputMode="decimal" className={clsx(inputClass, "w-32 text-right")} aria-label={`Preço de ${s.name}`} />
                  <SubmitButton variant="secondary" pendingText="…">
                    Guardar
                  </SubmitButton>
                </ActionForm>
                <ActionForm action={saveService} className="mt-1 flex justify-end">
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="name" value={s.name} />
                  <input type="hidden" name="category" value={s.category ?? ""} />
                  <input type="hidden" name="durationMin" value={s.durationMin ?? ""} />
                  <input type="hidden" name="price" value={s.price} />
                  <ActiveToggle active={s.active} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Novo serviço">
        <ActionForm action={saveService} className="flex flex-col gap-3">
          <Field label="Nome">
            <input name="name" required className={inputClass} />
          </Field>
          <Field label="Categoria">
            <input name="category" placeholder="Cabelo, Barba, Unhas…" className={inputClass} />
          </Field>
          <Field label="Preço (Kz)">
            <input name="price" required inputMode="decimal" className={inputClass} />
          </Field>
          <Field label="Duração (minutos)">
            <input name="durationMin" type="number" min={1} className={inputClass} />
          </Field>
          <SubmitButton>Adicionar</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

async function Professionals() {
  const [professionals, users] = await Promise.all([query<Professional[]>("/professionals"), query<UserSummary[]>("/users")]);
  const userName = (id?: string) => users.find((u) => u.id === id)?.name;
  // Sugestões comuns mais as especialidades já usadas, sem repetidos
  const specialties = [...new Set([...SPECIALTY_SUGGESTIONS, ...professionals.flatMap((p) => (p.specialty ? [p.specialty] : []))])].sort(
    (a, b) => a.localeCompare(b, "pt"),
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Profissionais">
        {professionals.length === 0 ? (
          <EmptyState>Ainda não há profissionais.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {professionals.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className={clsx(!p.active && "opacity-50")}>
                  <div className="font-semibold">
                    {p.name} {!p.active && <Badge>Inactivo</Badge>}
                  </div>
                  <div className="text-sm text-muted">
                    {p.specialty ?? "—"}
                    {p.userId && ` · utilizador: ${userName(p.userId) ?? "—"}`}
                  </div>
                </div>
                <ActionForm action={saveProfessional}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="name" value={p.name} />
                  <input type="hidden" name="specialty" value={p.specialty ?? ""} />
                  <input type="hidden" name="userId" value={p.userId ?? ""} />
                  <ActiveToggle active={p.active} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Novo profissional">
        <ActionForm action={saveProfessional} className="flex flex-col gap-3">
          <Field label="Nome">
            <input name="name" required className={inputClass} />
          </Field>
          <Field label="Especialidade" hint="Escolha da lista ou escreva uma nova">
            <input name="specialty" list="specialty-options" autoComplete="off" placeholder="Escolha ou escreva…" className={inputClass} />
            <datalist id="specialty-options">
              {specialties.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
          <Field label="Utilizador (opcional)" hint="Para o profissional ver os seus atendimentos">
            <select name="userId" className={inputClass} defaultValue="">
              <option value="">Sem utilizador</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </Field>
          <SubmitButton>Adicionar</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

async function Partners() {
  const [partners, users] = await Promise.all([query<Partner[]>("/partners"), query<UserSummary[]>("/users")]);
  const candidates = users.filter((u) => !partners.some((p) => p.userId === u.id));
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Sócios">
        {partners.length === 0 ? (
          <EmptyState>Ainda não há sócios.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {partners.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                <span className={clsx("font-semibold", !p.active && "opacity-50")}>
                  {p.name} {!p.active && <Badge>Inactivo</Badge>}
                </span>
                <ActionForm action={setPartnerActive}>
                  <input type="hidden" name="id" value={p.id} />
                  <ActiveToggle active={p.active} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Adicionar sócio">
        <ActionForm action={createPartner} className="flex flex-col gap-3">
          <Field label="Utilizador" hint="Se ainda não existir, crie-o no separador Utilizadores">
            <select name="userId" required className={inputClass} defaultValue="">
              <option value="" disabled>
                Escolha…
              </option>
              {candidates.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </Field>
          <SubmitButton>Adicionar</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

async function Users() {
  const [users, me] = await Promise.all([query<UserSummary[]>("/users"), query<Me>("/me")]);
  const isPartner = me.roles.includes("PARTNER");
  // O gerente não pode dar o papel de sócio (a API recusa)
  const assignable = ROLES.filter((r) => isPartner || r !== "PARTNER");
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Utilizadores">
        <p className="mb-2 text-sm text-muted">
          Utilizadores criados directamente na consola do Keycloak só aparecem depois de entrarem na aplicação.
        </p>
        <ul className="divide-y divide-line">
          {users.map((u) => {
            const self = u.id === me.id;
            const locked = !isPartner && u.roles.includes("PARTNER");
            return (
              <li key={u.id} className="py-2">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                    <span className={clsx("font-semibold", !u.active && "opacity-50")}>{u.name}</span>
                    {u.roles.map((r) => (
                      <Badge key={r} tone="info">
                        {ROLE_LABELS[r] ?? r}
                      </Badge>
                    ))}
                    {!u.active && <Badge>Inactivo</Badge>}
                    {self && <span className="text-xs text-muted">(você)</span>}
                  </summary>
                  {locked ? (
                    <p className="mt-2 text-sm text-muted">Só um sócio pode alterar utilizadores com o papel de sócio.</p>
                  ) : (
                    <ActionForm action={saveUser} className="mt-3 grid gap-3 sm:grid-cols-3">
                      <input type="hidden" name="id" value={u.id} />
                      <Field label="Nome">
                        <input name="name" required defaultValue={u.name} className={inputClass} />
                      </Field>
                      <Field label="Email">
                        <input name="email" type="email" defaultValue={u.email ?? ""} className={inputClass} />
                      </Field>
                      <Field label="Telefone">
                        <input name="phone" type="tel" defaultValue={u.phone ?? ""} className={inputClass} />
                      </Field>
                      {self ? (
                        // Os próprios papéis e o estado não se alteram: vão como estão
                        <>
                          {u.roles.map((r) => (
                            <input key={r} type="hidden" name="roles" value={r} />
                          ))}
                          <input type="hidden" name="active" value="true" />
                          <p className="text-sm text-muted sm:col-span-3">Não pode alterar os seus próprios papéis nem desactivar-se.</p>
                        </>
                      ) : (
                        <>
                          <fieldset className="flex flex-wrap gap-x-4 gap-y-2 text-sm sm:col-span-2">
                            <legend className="mb-1 font-semibold">Papéis</legend>
                            {assignable.map((r) => (
                              <label key={r} className="flex items-center gap-1.5">
                                <input type="checkbox" name="roles" value={r} defaultChecked={u.roles.includes(r)} />
                                {ROLE_LABELS[r]}
                              </label>
                            ))}
                          </fieldset>
                          <label className="flex items-center gap-1.5 self-end text-sm">
                            <input type="checkbox" name="active" value="true" defaultChecked={u.active} />
                            Activo
                          </label>
                        </>
                      )}
                      <div className="sm:col-span-3">
                        <SubmitButton variant="secondary" pendingText="A guardar…">
                          Guardar
                        </SubmitButton>
                      </div>
                    </ActionForm>
                  )}
                  {!locked && !self && (
                    <ActionForm action={deleteUser} className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                      <input type="hidden" name="id" value={u.id} />
                      <SubmitButton variant="danger" pendingText="A remover…" confirm={`Remover ${u.name}? Esta acção não pode ser desfeita.`}>
                        Remover
                      </SubmitButton>
                      <span className="text-xs text-muted">Só é possível sem registos associados; caso contrário, desactive-o.</span>
                    </ActionForm>
                  )}
                </details>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card title="Novo utilizador">
        <ActionForm action={createUser} className="flex flex-col gap-3">
          <Field label="Nome de utilizador" hint="Usado para entrar: 3 a 50 letras, números, pontos, hífens ou sublinhados">
            <input
              name="username"
              required
              pattern="[A-Za-z0-9._\-]{3,50}"
              autoCapitalize="none"
              autoComplete="off"
              className={inputClass}
            />
          </Field>
          <Field label="Nome">
            <input name="name" required maxLength={150} className={inputClass} />
          </Field>
          <Field label="Email">
            <input name="email" type="email" maxLength={150} className={inputClass} />
          </Field>
          <Field label="Telefone">
            <input name="phone" type="tel" maxLength={30} className={inputClass} />
          </Field>
          <Field label="Palavra-passe inicial" hint="Mínimo 8 caracteres. Será pedida uma nova no primeiro login">
            <input name="password" type="password" required minLength={8} maxLength={100} autoComplete="new-password" className={inputClass} />
          </Field>
          <fieldset className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <legend className="mb-1 font-semibold">Papéis</legend>
            {assignable.map((r) => (
              <label key={r} className="flex items-center gap-1.5">
                <input type="checkbox" name="roles" value={r} />
                {ROLE_LABELS[r]}
              </label>
            ))}
          </fieldset>
          <SubmitButton>Criar</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

async function Categories() {
  const categories = await query<ExpenseCategory[]>("/expense-categories");
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Categorias de despesa">
        {categories.length === 0 ? (
          <EmptyState>Ainda não há categorias.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span className="font-semibold">{c.name}</span>
                <span className="flex gap-2">
                  <Badge>{c.type === "FIXED" ? "Fixa" : "Variável"}</Badge>
                  <Badge tone="info">Envelope {ENVELOPE_LABELS[c.defaultEnvelope]}</Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Nova categoria">
        <ActionForm action={createCategory} className="flex flex-col gap-3">
          <Field label="Nome">
            <input name="name" required className={inputClass} />
          </Field>
          <Field label="Tipo">
            <select name="type" className={inputClass}>
              <option value="FIXED">Fixa</option>
              <option value="VARIABLE">Variável</option>
            </select>
          </Field>
          <Field label="Envelope por omissão">
            <select name="defaultEnvelope" className={inputClass}>
              <option value="EXPENSES">Despesas</option>
              <option value="RENT">Renda</option>
            </select>
          </Field>
          <SubmitButton>Adicionar</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

async function Recurring() {
  const [items, categories] = await Promise.all([
    query<RecurringExpense[]>("/recurring-expenses"),
    query<ExpenseCategory[]>("/expense-categories"),
  ]);
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? "—";
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card
        title="Despesas recorrentes"
        actions={
          <ActionForm action={generateRecurring}>
            <SubmitButton variant="secondary" pendingText="A gerar…">
              Gerar as deste mês
            </SubmitButton>
          </ActionForm>
        }
      >
        <p className="mb-2 text-sm text-muted">São criadas automaticamente no dia 1 de cada mês.</p>
        {items.length === 0 ? (
          <EmptyState>Sem despesas recorrentes.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className={clsx(!r.active && "opacity-50")}>
                  <div className="font-semibold">
                    {r.description} {!r.active && <Badge>Inactiva</Badge>}
                  </div>
                  <div className="text-sm text-muted">
                    Dia {r.dayOfMonth} · {categoryName(r.categoryId)} · envelope {ENVELOPE_LABELS[r.envelope]}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tabular-nums">{formatKz(r.amount)}</span>
                  <ActionForm action={saveRecurring}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="categoryId" value={r.categoryId} />
                    <input type="hidden" name="description" value={r.description} />
                    <input type="hidden" name="amount" value={r.amount} />
                    <input type="hidden" name="dayOfMonth" value={r.dayOfMonth} />
                    <input type="hidden" name="envelope" value={r.envelope} />
                    <ActiveToggle active={r.active} />
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Nova despesa recorrente">
        <ActionForm action={saveRecurring} className="flex flex-col gap-3">
          <Field label="Descrição">
            <input name="description" required placeholder="Renda da loja" className={inputClass} />
          </Field>
          <Field label="Categoria">
            <select name="categoryId" required className={inputClass} defaultValue="">
              <option value="" disabled>
                Escolha…
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Valor (Kz)">
            <input name="amount" required inputMode="decimal" className={inputClass} />
          </Field>
          <Field label="Dia do mês">
            <input name="dayOfMonth" type="number" min={1} max={31} defaultValue={1} required className={inputClass} />
          </Field>
          <SubmitButton>Adicionar</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

async function Company() {
  const me = await query<Me>("/me");
  return (
    <Card title="Aparência" className="max-w-2xl">
      <p className="mb-4 text-sm text-muted">
        A cara da aplicação para todos os utilizadores de {me.tenant.name}. Não muda serviços, preços nem a divisão do mês.
      </p>
      <ActionForm action={saveCompany} className="flex flex-col gap-4">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">Aparência</legend>
          {BUSINESS_TYPES.map((t) => (
            // Cada opção leva a sua própria aparência: a pré-visualização mostra as cores e o padrão verdadeiros
            <label
              key={t.value}
              data-look={lookOf(t.value)}
              className="group flex cursor-pointer flex-col gap-3 rounded-3xl bg-canvas p-3 text-ink ring-1 ring-line transition has-checked:ring-2 has-checked:ring-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input type="radio" name="businessType" value={t.value} defaultChecked={me.tenant.businessType === t.value} className="sr-only" />
              <div aria-hidden className="relative overflow-hidden rounded-2xl bg-nav p-4 text-white">
                <div className="brand-motif absolute -top-10 -right-10 size-32 rounded-full" />
                <div className="relative text-xs text-white/70">Receita do mês</div>
                <div className="relative mt-0.5 text-xl font-extrabold tracking-tight tabular-nums">{formatKz("1500000")}</div>
                <span className="relative mt-3 inline-flex h-7 items-center rounded-full bg-brand px-3 text-xs font-semibold">Atendimentos</span>
              </div>
              <div className="flex items-center gap-3 px-1 pb-1">
                <span className="grid size-5 shrink-0 place-items-center rounded-full ring-2 ring-line group-has-checked:ring-brand">
                  <span className="size-2.5 rounded-full bg-brand opacity-0 group-has-checked:opacity-100" />
                </span>
                <span>
                  <span className="block font-bold">{t.label}</span>
                  <span className="block text-sm text-muted">{t.description}</span>
                </span>
              </div>
            </label>
          ))}
        </fieldset>
        <div>
          <SubmitButton pendingText="A guardar…">Guardar aparência</SubmitButton>
        </div>
      </ActionForm>
    </Card>
  );
}

async function Rules() {
  const [current, history, partners, professionals] = await Promise.all([
    query<RuleSet>("/split-rules"),
    query<RuleSet[]>("/split-rules/history"),
    query<Partner[]>("/partners"),
    query<Professional[]>("/professionals"),
  ]);
  const label = (r: RuleSet["rules"][number]) =>
    r.destination === "SALARIES"
      ? `Salário: ${r.professionalName}`
      : r.professionalId
        ? `Profissional: ${r.professionalName} (percentagem própria)`
        : (({ PROFESSIONALS: "Profissionais (base, sobre a produção de cada um)", EXPENSES: "Envelope de despesas", RENT: "Envelope da renda" })[
            r.destination
          ] ?? `Sócio: ${r.partnerName}`);
  // O salário é um valor mensal; as outras regras são percentagens
  const value = (r: RuleSet["rules"][number]) => (r.destination === "SALARIES" ? formatKz(r.amount) : formatPercent(r.percentage ?? 0));
  // O formulário parte das percentagens em vigor (as próprias e os salários dos profissionais ficam à parte)
  const percentOf = (destination: string, partnerId?: string) =>
    current.rules.find((r) => r.destination === destination && !r.professionalId && (!partnerId || r.partnerId === partnerId))?.percentage ??
    "";
  const perProfessional = (destination: string, key: "percentage" | "amount") =>
    current.rules.flatMap((r) => (r.destination === destination && r.professionalId ? [{ professionalId: r.professionalId, value: r[key] ?? "" }] : []));
  const ownRates = perProfessional("PROFESSIONALS", "percentage");
  const salaries = perProfessional("SALARIES", "amount");
  // Os inactivos não podem ter percentagem própria nem salário (a API recusa)
  const activeProfessionals = professionals.filter((p) => p.active).map((p) => ({ id: p.id, name: p.name }));
  // Por omissão, o início do mês corrente; nunca antes do conjunto mais recente (a API recusa)
  const latest = history.reduce((max, set) => (set.validFrom && set.validFrom > max ? set.validFrom : max), "");
  const firstOfMonth = `${currentPeriod()}-01`;
  const validFrom = latest > firstOfMonth ? latest : firstOfMonth;
  const activePartners = partners.filter((p) => p.active);
  const percentInput = (name: string, defaultValue: string, label: string) => (
    <input
      name={name}
      data-percent
      defaultValue={defaultValue}
      inputMode="decimal"
      placeholder="0"
      className={clsx(inputClass, "w-24 text-right")}
      aria-label={`Percentagem: ${label}`}
    />
  );
  const row = (label: string, input: ReactNode, hint?: string) => (
    <div className="flex items-center justify-between gap-3 py-2">
      <span>
        <span className="block">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className="flex items-center gap-1.5">
        {input}
        <span className="text-muted">%</span>
      </span>
    </div>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={current.rules.length === 0 ? "Definir divisão" : "Alterar divisão"} className="order-1">
        <ActionForm action={saveSplitRules} className="flex flex-col gap-3">
          <div className="divide-y divide-line">
            {row(
              "Profissionais (base)",
              percentInput("PROFESSIONALS", percentOf("PROFESSIONALS"), "profissionais"),
              "Sobre a produção de cada um, para quem não tem percentagem própria",
            )}
            {activePartners.map((p) => (
              <div key={p.id}>
                <input type="hidden" name="partnerId" value={p.id} />
                {row(`Sócio: ${p.name}`, percentInput(`partner-${p.id}`, percentOf("PARTNER", p.id), p.name))}
              </div>
            ))}
            {row("Envelope de despesas", percentInput("EXPENSES", percentOf("EXPENSES"), "despesas"))}
            {row("Envelope da renda", percentInput("RENT", percentOf("RENT"), "renda"))}
          </div>
          {activePartners.length === 0 && (
            <p className="text-sm text-muted">Ainda não há sócios activos. Adicione-os no separador Sócios para lhes dar uma parte.</p>
          )}
          <SplitTotal />
          <fieldset className="flex flex-col gap-2 border-t border-line pt-3">
            <legend className="sr-only">Percentagem própria por profissional</legend>
            <span className="font-semibold">Percentagem própria por profissional</span>
            <span className="text-xs text-muted">
              Para quem tem contrato diferente da base. Não entra nos 100%: o que um profissional recebe a mais sai da parte dos
              sócios; o que recebe a menos vai para eles, na proporção das suas percentagens.
            </span>
            <ProfessionalRates professionals={activeProfessionals} initial={ownRates} />
          </fieldset>
          <fieldset className="flex flex-col gap-2 border-t border-line pt-3">
            <legend className="sr-only">Salário mensal por profissional</legend>
            <span className="font-semibold">Salário mensal por profissional</span>
            <span className="text-xs text-muted">
              Para quem recebe um salário fixo em vez de comissão. A percentagem base sobre o que estes profissionais facturam vai
              para o envelope dos salários, que paga os salários do mês; o que sobra fica no envelope. Não entra nos 100% e um
              profissional não pode ter salário e percentagem própria ao mesmo tempo.
            </span>
            <ProfessionalRates professionals={activeProfessionals} initial={salaries} field="salary" unit="Kz" valueLabel="Salário mensal" />
          </fieldset>
          <Field label="Em vigor a partir de" hint="A base, os sócios, as despesas e a renda têm de somar 100%. Com a mesma data, substitui o conjunto existente.">
            <input name="validFrom" type="date" required min={latest || undefined} defaultValue={validFrom} className={inputClass} />
          </Field>
          <SubmitButton pendingText="A guardar…">Guardar divisão</SubmitButton>
        </ActionForm>
      </Card>
      <Card title="Regras em vigor">
        {current.rules.length === 0 ? (
          <EmptyState>Não há regras em vigor.</EmptyState>
        ) : (
          <>
            <p className="mb-2 text-sm text-muted">Desde {formatDate(current.validFrom!)}</p>
            <ul className="divide-y divide-line">
              {current.rules.map((r) => (
                <li key={r.id} className="flex justify-between py-2">
                  <span>{label(r)}</span>
                  <span className="font-semibold tabular-nums">{value(r)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <Card title="Histórico" className="order-2 lg:col-span-2">
        {history.length === 0 && <EmptyState>Sem histórico.</EmptyState>}
        <ul className="divide-y divide-line text-sm">
          {history.map((set) => (
            <li key={set.validFrom} className="py-2">
              <div className="font-semibold">
                {formatDate(set.validFrom!)} → {set.validTo ? formatDate(set.validTo) : "em vigor"}
              </div>
              <div className="text-muted">{set.rules.map((r) => `${label(r)} ${value(r)}`).join(" · ")}</div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
