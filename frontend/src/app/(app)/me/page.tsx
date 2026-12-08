import { PeriodNav } from "@/components/period-nav";
import { Badge, Card, EmptyState, PageHeader, Stat } from "@/components/ui";
import { api } from "@/lib/api";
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
    api<VisitSummary>(`/visits/summary?period=${period}`),
    api<Visit[]>(`/visits?from=${period}-01&to=${period}-${lastDay}&status=COMPLETED`),
    api<Statement>(`/closings/${period}/my-statement`).catch(() => null),
  ]);
  const mine = summary.rows[0];
  const person = statement?.people[0];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="O meu mês" actions={<PeriodNav period={period} basePath="/me" />} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Atendimentos" value={mine?.visits ?? 0} />
        <Stat label="Total facturado" value={formatKz(mine?.total ?? 0)} />
        <Stat label={`A minha parte (${Number(summary.professionalsRate)}%)`} value={formatKz(mine?.estimatedShare ?? 0)} tone="success" />
        {person && <Stat label="Adiantamentos" value={formatKz(person.advances)} />}
      </div>

      {person && (
        <Card
          title="A receber"
          actions={
            statement.provisional ? (
              <Badge tone="warning">Provisório</Badge>
            ) : (
              <Badge tone={statement.status === "CLOSED" ? "success" : statement.status === "PENDING_APPROVAL" ? "warning" : "info"}>
                {STATUS_LABELS[statement.status ?? "OPEN"]}
              </Badge>
            )
          }
        >
          <div className="text-3xl font-semibold tabular-nums">{formatKz(person.net)}</div>
          <p className="text-sm text-zinc-500">
            Bruto {formatKz(person.gross)} − adiantamentos {formatKz(person.advances)}
          </p>
        </Card>
      )}

      <Card title="Os meus atendimentos">
        {visits.length === 0 ? (
          <EmptyState>Sem atendimentos neste mês.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
            {visits.map((v) => (
              <li key={v.id} className="flex justify-between gap-2 py-2">
                <span>
                  <span className="tabular-nums text-zinc-500">
                    {formatDate(v.visitedAt)} {formatTime(v.visitedAt)}
                  </span>{" "}
                  · {v.items.map((i) => i.serviceName).join(" + ")}
                </span>
                <span className="font-medium tabular-nums">{formatKz(v.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
