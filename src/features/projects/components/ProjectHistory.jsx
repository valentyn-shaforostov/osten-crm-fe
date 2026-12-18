import { TablePagination } from "@/components/ui/table-pagination";
import { useState } from "react";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Card } from "@/components/ui/card";
import { useProjectHistory } from "@/features/projects/hooks/useProjects";
import { historyLabel, projectEmployeeLabel } from "@/features/projects/utils/projectLabels";
import { formatMoney } from "@/features/invoices/utils/money";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useUser } from "@/features/users/hooks/useUsers";
import { errorMessage } from "@/lib/api-data";

const dateTime = (value) => value ? new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";
const fieldLabels = { amount: "суму", paid_amount: "суму оплати", currency: "валюту", due_date: "термін оплати", issue_date: "дату виставлення", status: "статус", manager_id: "керівника", practice_id: "практику", stage_id: "стадію" };
const isFinancialEvent = (event) => `${event?.event_type || event?.type || event?.action || ""}`.toLowerCase().startsWith("invoice") || `${event?.entity_type || ""}`.toLowerCase() === "invoice";
const employeeFields = { manager_id: "Керівник", initiator_id: "Ініціатор" };

function HistoricalEmployee({ id, project }) {
  const { hasPermission } = useAuth();
  const current = [project?.manager, project?.initiator].find((person) => person?.id === id);
  const query = useUser(id && !current && hasPermission("users.view") ? id : undefined);
  if (!id) return "Не призначено";
  const employee = current || query.data;
  return employee ? projectEmployeeLabel(employee) : id;
}

function AssignmentChanges({ changes, project }) {
  return Object.entries(employeeFields).map(([key, label]) => {
    const change = changes?.[key];
    if (!change || !Object.hasOwn(change, "new")) return null;
    return <p key={key} className="mt-1 break-words text-xs text-copy-muted">
      {label} · {Object.hasOwn(change, "old") && <><HistoricalEmployee id={change.old} project={project} /> → </>}
      <HistoricalEmployee id={change.new} project={project} />
    </p>;
  });
}

function displayValue(value, event) { if (value == null) return "—"; const field = event?.field || event?.field_name; if (["amount", "paid_amount", "outstanding_amount"].includes(field)) return formatMoney(value, event.currency || event.metadata?.currency || "UAH"); if (typeof value === "object") return value.name || value.label || value.display_value || "Змінено значення"; return String(value); }
export function ProjectHistory({ projectId, project, canViewFinance = false }) { const [page, setPage] = useState(1); const query = useProjectHistory(projectId, { page, page_size: 20, order: "desc" });  if (query.isPending) return <BrandLoader label="Завантажуємо історію…" />; if (query.isError) return <Card className="p-10 text-center text-danger">{errorMessage(query.error)}</Card>; const events = query.data.items.filter((event) => canViewFinance || !isFinancialEvent(event)); if (!events.length) return <Card className="p-10 text-center text-sm text-copy-muted">Історія змін порожня</Card>; return <div><ol className="relative ml-2 border-l border-outline">{events.map((event) => <li key={event.id} className="relative mb-5 ml-5 last:mb-0"><span className="absolute -left-[25px] top-1 size-2.5 rounded-full border-2 border-surface bg-lime-dark" /><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-sm font-bold">{historyLabel(event)}</h3><time className="text-xs text-copy-faint">{dateTime(event.created_at || event.occurred_at)}</time></div><p className="mt-1 text-xs text-copy-muted">{projectEmployeeLabel(event.user || event.actor || event.created_by)}</p><AssignmentChanges changes={event.changes} project={project} />{event.field || event.field_name ? <p className="mt-1 text-xs font-semibold text-copy-muted">Змінено {fieldLabels[event.field || event.field_name] || "значення"}</p> : null}{(event.old_value != null || event.new_value != null) && <div className="mt-2 flex flex-wrap gap-2 text-xs"><span className="max-w-full break-words rounded bg-red-50 px-2 py-1 text-danger">{displayValue(event.old_value, event)}</span><span>→</span><span className="max-w-full break-words rounded bg-lime-soft px-2 py-1">{displayValue(event.new_value, event)}</span></div>}</li>)}</ol>{query.data.total > 20 && <TablePagination page={page} pageSize={20} total={query.data?.total || 0} pending={query.isFetching} onPage={setPage} />}</div>; }
