import clsx from "clsx";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, Field, PageHeader, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { ENVELOPE_LABELS, ROLE_LABELS, formatDate, formatKz, formatPercent } from "@/lib/format";
import { requireSession } from "@/lib/session";
import { ROLES } from "@/lib/tokens";
import type { ExpenseCategory, Me, Partner, Professional, RecurringExpense, RuleSet, Service, UserSummary } from "@/lib/types";
import {
  createCategory,
  createPartner,
  generateRecurring,
  saveProfessional,
  saveRecurring,
  saveService,
  saveUser,
  setPartnerActive,
} from "./actions";

const TABS = [
  { id: "services", label: "Serviços" },
  { id: "professionals", label: "Profissionais" },
  { id: "partners", label: "Sócios" },
  { id: "users", label: "Utilizadores" },
  { id: "categories", label: "Categorias de despesa" },
  { id: "recurring", label: "Despesas recorrentes" },
  { id: "rules", label: "Regras de divisão" },
] as const;

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  await requireSession(["PARTNER", "MANAGER"]);
  const { tab: raw } = await searchParams;
  const tab = TABS.find((t) => t.id === raw)?.id ?? "services";

  return (
    <div>
      <PageHeader title="Cadastros" />
      <nav className="mb-4 flex gap-1 overflow-x-auto" aria-label="Secções">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/settings?tab=${t.id}`}
            className={clsx(
              "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm",
              t.id === tab ? "bg-zinc-200 font-medium dark:bg-zinc-800" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900",
            )}
          >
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
    </div>
  );
}

function ActiveToggle({ active }: { active: boolean }) {
  return (
    <>
      <input type="hidden" name="active" value={String(!active)} />
      <SubmitButton variant="ghost" pendingText="…">
        {active ? "Desactivar" : "Activar"}
      </SubmitButton>
    </>
  );
}

async function Services() {
  const services = await api<Service[]>("/services");
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Serviços e preços">
        {services.length === 0 ? (
          <EmptyState>Ainda não há serviços.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {services.map((s) => (
              <li key={s.id} className="py-2">
                <ActionForm action={saveService} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="name" value={s.name} />
                  <input type="hidden" name="category" value={s.category ?? ""} />
                  <input type="hidden" name="durationMin" value={s.durationMin ?? ""} />
                  <input type="hidden" name="active" value={String(s.active)} />
                  <span className={clsx("min-w-40 flex-1 font-medium", !s.active && "opacity-50")}>
                    {s.name} {s.category && <span className="text-xs text-zinc-500">· {s.category}</span>}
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
  const [professionals, users] = await Promise.all([api<Professional[]>("/professionals"), api<UserSummary[]>("/users")]);
  const userName = (id?: string) => users.find((u) => u.id === id)?.name;
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Profissionais">
        {professionals.length === 0 ? (
          <EmptyState>Ainda não há profissionais.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {professionals.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className={clsx(!p.active && "opacity-50")}>
                  <div className="font-medium">
                    {p.name} {!p.active && <Badge>Inactivo</Badge>}
                  </div>
                  <div className="text-sm text-zinc-500">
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
          <Field label="Especialidade">
            <input name="specialty" placeholder="Barbeiro, Cabeleireira…" className={inputClass} />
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
  const [partners, users] = await Promise.all([api<Partner[]>("/partners"), api<UserSummary[]>("/users")]);
  const candidates = users.filter((u) => !partners.some((p) => p.userId === u.id));
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Sócios">
        {partners.length === 0 ? (
          <EmptyState>Ainda não há sócios.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {partners.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                <span className={clsx("font-medium", !p.active && "opacity-50")}>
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
          <Field label="Utilizador" hint="O utilizador tem de ter entrado na aplicação pelo menos uma vez">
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
  const [users, me] = await Promise.all([api<UserSummary[]>("/users"), api<Me>("/me")]);
  const isPartner = me.roles.includes("PARTNER");
  // O gerente não pode dar o papel de sócio (a API recusa)
  const assignable = ROLES.filter((r) => isPartner || r !== "PARTNER");
  return (
    <Card title="Utilizadores">
      <p className="mb-2 text-sm text-zinc-500">
        Só aparecem utilizadores que já entraram na aplicação. Novos utilizadores criam-se na consola do Keycloak.
      </p>
      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {users.map((u) => {
          const self = u.id === me.id;
          const locked = !isPartner && u.roles.includes("PARTNER");
          return (
            <li key={u.id} className="py-2">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                  <span className={clsx("font-medium", !u.active && "opacity-50")}>{u.name}</span>
                  {u.roles.map((r) => (
                    <Badge key={r} tone="info">
                      {ROLE_LABELS[r] ?? r}
                    </Badge>
                  ))}
                  {!u.active && <Badge>Inactivo</Badge>}
                  {self && <span className="text-xs text-zinc-500">(você)</span>}
                </summary>
                {locked ? (
                  <p className="mt-2 text-sm text-zinc-500">Só um sócio pode alterar utilizadores com o papel de sócio.</p>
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
                        <p className="text-sm text-zinc-500 sm:col-span-3">Não pode alterar os seus próprios papéis nem desactivar-se.</p>
                      </>
                    ) : (
                      <>
                        <fieldset className="flex flex-wrap gap-x-4 gap-y-2 text-sm sm:col-span-2">
                          <legend className="mb-1 font-medium">Papéis</legend>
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
              </details>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

async function Categories() {
  const categories = await api<ExpenseCategory[]>("/expense-categories");
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card title="Categorias de despesa">
        {categories.length === 0 ? (
          <EmptyState>Ainda não há categorias.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span className="font-medium">{c.name}</span>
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
    api<RecurringExpense[]>("/recurring-expenses"),
    api<ExpenseCategory[]>("/expense-categories"),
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
        <p className="mb-2 text-sm text-zinc-500">São criadas automaticamente no dia 1 de cada mês.</p>
        {items.length === 0 ? (
          <EmptyState>Sem despesas recorrentes.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {items.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className={clsx(!r.active && "opacity-50")}>
                  <div className="font-medium">
                    {r.description} {!r.active && <Badge>Inactiva</Badge>}
                  </div>
                  <div className="text-sm text-zinc-500">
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

async function Rules() {
  const [current, history] = await Promise.all([api<RuleSet>("/split-rules"), api<RuleSet[]>("/split-rules/history")]);
  const label = (r: RuleSet["rules"][number]) =>
    ({ PROFESSIONALS: "Profissionais (sobre a produção de cada um)", EXPENSES: "Envelope de despesas", RENT: "Envelope da renda" })[
      r.destination
    ] ?? `Sócio: ${r.partnerName}`;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Regras em vigor">
        {current.rules.length === 0 ? (
          <EmptyState>Não há regras em vigor.</EmptyState>
        ) : (
          <>
            <p className="mb-2 text-sm text-zinc-500">Desde {formatDate(current.validFrom!)}</p>
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {current.rules.map((r) => (
                <li key={r.id} className="flex justify-between py-2">
                  <span>{label(r)}</span>
                  <span className="font-semibold tabular-nums">{formatPercent(r.percentage)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <Card title="Histórico">
        <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
          {history.map((set) => (
            <li key={set.validFrom} className="py-2">
              <div className="font-medium">
                {formatDate(set.validFrom!)} → {set.validTo ? formatDate(set.validTo) : "em vigor"}
              </div>
              <div className="text-zinc-500">{set.rules.map((r) => `${label(r)} ${formatPercent(r.percentage)}`).join(" · ")}</div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
