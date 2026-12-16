import { PeriodNav } from "@/components/period-nav";
import { Badge, Card, EmptyState, Highlight, PageHeader, Stat } from "@/components/ui";
import { query } from "@/lib/api";
import { currentPeriod, formatDate, formatKz, formatTime, isPeriod, STATUS_LABELS } from "@/lib/format";
import { requireSession } from "@/lib/session";
import type { Statement, Visit, VisitSummary } from "@/lib/types";

export default async function MyMonthPage({ searchParams }: PageProps<"/me">) {
  await requireSession(["PROFESSIONAL"]);
  const { period: raw } = await searchParams;
  const period = isPeriod(raw) ? raw : currentPeriod();
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const [summary, visits, statement] = await Promise.all([
    query<VisitSummary>(`/visits/summary?period=${period}`),
    query<Visit[]>(`/visits?from=${period}-01&to=${period}-${lastDay}&status=COMPLETED`),
    query<Statement>(`/closings/${period}/my-statement`).catch(() => null),
  ]);
  const mine = summary.rows[0];
  const person = statement?.people[0];
  // Quem tem salário mensal não recebe comissão: o salário vem na linha SALARIES do extracto
  const salary = person?.lines.find((l) => l.destination === "SALARIES" && l.professionalId);
  const salaried = !!mine?.salaried || !!salary;
  const shareLabel = `A minha parte (${Number(mine?.rate ?? summary.professionalsRate)}%)`;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="O meu mês" actions={<PeriodNav period={period} basePath="/me" />} />

      {person ? (
        <Highlight label="A receber" value={formatKz(person.net)}>
          <div className="flex flex-wrap items-center gap-2 text-sm text-white/70">
            {statement.provisional ? (
              <Badge tone="warning">Provisório</Badge>
            ) : (
              <Badge tone={statement.status === "CLOSED" ? "success" : statement.status === "PENDING_APPROVAL" ? "warning" : "info"}>
                {STATUS_LABELS[statement.status ?? "OPEN"]}
              </Badge>
            )}
            <span>
              Bruto {formatKz(person.gross)} − adiantamentos {formatKz(person.advances)}
            </span>
          </div>
        </Highlight>
      ) : salaried ? (
        <Highlight label="Salário mensal" value="—">
          <span className="text-sm text-white/70">O valor aparece quando o fecho do mês for calculado.</span>
        </Highlight>
      ) : (
        <Highlight label={shareLabel} value={formatKz(mine?.estimatedShare ?? 0)} />
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Atendimentos" value={mine?.visits ?? 0} />
        <Stat label="Total facturado" value={formatKz(mine?.total ?? 0)} />
        {person &&
          (salaried ? (
            <Stat label="Salário mensal" value={formatKz(salary?.grossAmount)} tone="success" />
          ) : (
            <Stat label={shareLabel} value={formatKz(mine?.estimatedShare ?? 0)} tone="success" />
          ))}
        {person && <Stat label="Adiantamentos" value={formatKz(person.advances)} />}
      </div>

      <Card title="Os meus atendimentos">
        {visits.length === 0 ? (
          <EmptyState>Sem atendimentos neste mês.</EmptyState>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {visits.map((v) => (
              <li key={v.id} className="flex justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <span>
                  <span className="block font-semibold">{v.items.map((i) => i.serviceName).join(" + ")}</span>
                  <span className="text-muted tabular-nums">
                    {formatDate(v.visitedAt)} {formatTime(v.visitedAt)}
                  </span>
                </span>
                <span className="font-bold tabular-nums">{formatKz(v.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
