import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Phone, UserRound } from "lucide-react";
import { useLocation } from "react-router-dom";
import { KanbanBoard, KanbanNotice } from "@/components/kanban/KanbanBoard";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { changeLeadStage, getConversion, getLeads } from "@/features/leads/api/leads.api";
import { leadKeys } from "@/features/leads/hooks/useLeads";
import { LEAD_STATUSES, leadName, leadSourceLabel, personName } from "@/features/leads/utils/leadFormatters";
import { errorMessage, formatDate } from "@/lib/api-data";
import { LeadConversionWizard } from "./LeadConversionWizard";

const archive = (lead) => lead.is_archived || lead.archived_at;
const liveCatalog = (entry) => entry.is_active !== false;

export function LeadsKanban({ filters, stages }) {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const client = useQueryClient();
  const [notice, setNotice] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const locked = useRef(false);
  const columns = (stages.data?.items || [])
    .map((stage) => ({
      id: String(stage.id), label: stage.name,
      groupStart: stage.code === "documents_received",
      filteredOut: Boolean(filters.stage_id && String(stage.id) !== filters.stage_id),
      filters: { ...filters, stage_id: stage.id, page: 1 }, stage,
    }));

  const refresh = (id) => Promise.all([
    client.invalidateQueries({ queryKey: leadKeys.lists() }),
    client.invalidateQueries({ queryKey: leadKeys.detail(id) }),
    client.invalidateQueries({ queryKey: leadKeys.historyRoot(id) }),
    client.invalidateQueries({ queryKey: leadKeys.conversion(id) }),
    client.invalidateQueries({ queryKey: ["dashboard", "widget"] }),
    client.invalidateQueries({ queryKey: ["reports"] }),
  ]);
  const mutation = useMutation({
    mutationFn: ({ id, target }) => changeLeadStage(id, target.id),
  });
  const canMove = (lead, target) => !archive(lead) && liveCatalog(target.stage) && hasPermission("leads.change_stage");
  const run = async (lead, action, success) => {
    if (locked.current) return;
    locked.current = true;
    setBusyId(lead.id);
    setNotice(null);
    try {
      await mutation.mutateAsync({ id: lead.id, ...action });
      await refresh(lead.id);
      setWorkflow(null);
      setNotice({ text: success });
    } catch (error) {
      await refresh(lead.id);
      if (action.target && error.code === "LEAD_CONVERSION_REQUIRED" && hasPermission("leads.convert")) {
        setWorkflow({ lead, target: action.target });
      } else {
        setNotice({ kind: "error", text: error.code === "LEAD_CONVERSION_REQUIRED"
          ? "Для переходу потрібне право конвертації звернення"
          : errorMessage(error) });
      }
    } finally {
      locked.current = false;
      setBusyId(null);
    }
  };
  const move = (lead, target) => {
    if (!workflow && canMove(lead, target)) run(lead, { target }, `Переміщено до «${target.label}»`);
  };
  const close = () => {
    if (locked.current) return;
    setWorkflow(null);
    setNotice(null);
  };
  const converted = async (_result, _mode, uncertain) => {
    const { lead, target } = workflow;
    if (uncertain) {
      let state;
      try {
        state = await getConversion(lead.id);
      } catch {
        await refresh(lead.id);
        return;
      }
      if ((state.conversion_status || state.status) !== "converted") {
        await refresh(lead.id);
        return;
      }
    }
    await Promise.all([refresh(lead.id), client.invalidateQueries({ queryKey: ["clients"] }), client.invalidateQueries({ queryKey: ["projects"] })]);
    setWorkflow(null);
    if (target.stage.code !== "documents_received") {
      await run(lead, { target }, "Конвертацію завершено");
    } else {
      setNotice({ text: "Конвертацію завершено" });
    }
  };

  if (stages.isPending) return <p role="status" className="p-4 text-sm text-copy-muted">Завантажуємо етапи воронки…</p>;
  if (stages.isError) return <div className="space-y-2 p-4">
    <p role="alert" className="text-danger">{errorMessage(stages.error)}</p>
    <Button variant="outline" onClick={() => stages.refetch()}>Спробувати ще</Button>
  </div>;

  return <>
    <KanbanNotice notice={notice} clear={setNotice} />
    <KanbanBoard label="Канбан потенційних клієнтів" columns={columns} listKey={leadKeys.lists()} loadPage={getLeads}
      canMove={canMove} onMove={move} busyId={busyId || workflow?.lead.id}
      cardLink={(lead) => ({ to: `/leads/${lead.id}`, state: { from: location.pathname + location.search }, "aria-label": leadName(lead) })}
      renderCard={(lead) => <LeadKanbanCard lead={lead} />} />
    {workflow && <LeadConversionWizard lead={workflow.lead} currentUser={user}
      open onClose={close} onSuccess={converted} />}
  </>;
}

function LeadKanbanCard({ lead }) {
  return (
    <div className="space-y-2.5">
      <p className="break-words text-sm font-semibold leading-snug text-ink">{leadName(lead)}</p>
      <div className="space-y-1.5 text-xs leading-relaxed text-copy-muted">
        {lead.phone && <p className="flex items-start gap-2">
          <Phone className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{lead.phone}</span>
        </p>}
        <p className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{formatDate(lead.created_at)}{(lead.source || lead.channel) && ` · ${leadSourceLabel(lead)}`}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline pt-2.5">
        <p className="flex min-w-0 items-start gap-1.5 text-xs font-medium leading-relaxed text-ink">
          <UserRound className="mt-0.5 size-3.5 shrink-0 text-copy-muted" aria-hidden="true" />
          <span className="min-w-0 break-words">
            {lead.responsible_user ? personName(lead.responsible_user) : "Відповідальну особу не призначено"}
          </span>
        </p>
        {LEAD_STATUSES[lead.status] && <StatusBadge status={lead.status}>{LEAD_STATUSES[lead.status]}</StatusBadge>}
      </div>
    </div>
  );
}
