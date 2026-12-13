import { PageHeader } from "@/components/ui";
import { query } from "@/lib/api";
import { requireSession } from "@/lib/session";
import type { Professional, Service } from "@/lib/types";
import { VisitForm } from "./visit-form";

export default async function NewVisitPage() {
  await requireSession(["PARTNER", "MANAGER", "CASHIER"]);
  const [professionals, services] = await Promise.all([
    query<Professional[]>("/professionals?active=true"),
    query<Service[]>("/services?active=true"),
  ]);

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Novo atendimento" />
      <VisitForm professionals={professionals} services={services} />
    </div>
  );
}
