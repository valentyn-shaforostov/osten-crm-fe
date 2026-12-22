import { useState } from "react";
import { Link } from "react-router-dom";
import { ReportEntityName } from "@/features/reports/components/ReportEntityName";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { TablePagination } from "@/components/ui/table-pagination";
import { activityDuration } from "@/features/activities/utils/activity";
import { importPanel, linkClass, pageSize, rowStates } from "./model";
import { useImportRead } from "./queries";
import { ImportResponsiveTable, Metrics, QueryState } from "./shared";
import { isHistoricalExpense, needsDuplicateDecision } from "./activityModel";
import { ActivityImportRowDialog } from "./ActivityImportRowDialog";

const headers = ["Рядок Excel", "Дата", "Співробітник", "Проєкт", "Клієнт", "Опис", "Вид діяльності", "Фактичний час", "Округлений час", "Історичний інвойс", "Стан", "Дії"];

export function ActivityImportRows({ id, mode, statistics, editable, busy, onSave }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const report = mode === "report";
  const duplicates = mode === "duplicates";
  const warnings = status === "warnings";
  const query = useImportRead(id, report ? "report" : "preview", {
    page, page_size: pageSize, status: duplicates ? "needs_mapping" : warnings ? undefined : status || undefined,
  });
  return <Card className={importPanel}>
    <h3 className="section-title">{report ? "Звіт імпорту" : duplicates ? "Потенційні дублікати" : "Попередній перегляд"}</h3>
    {duplicates ? <p className="text-sm text-copy-muted">Показано повтори, які потребують рішення, на поточній сторінці винятків. Після групового зіставлення залишаються тільки нерозв’язані рядки.</p>
      : <Field label="Стан рядка"><Select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
        <option value="">Усі стани</option>
        {Object.entries(rowStates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        <option value="warnings">Попередження на сторінці</option>
      </Select></Field>}
    <QueryState query={query}>{(data) => {
      const rows = duplicates ? data.items.filter(needsDuplicateDecision) : warnings ? data.items.filter((row) => row.warnings?.length) : data.items;
      return <>
        {report && <Reconciliation report={data} statistics={statistics} />}
        <ImportResponsiveTable label={report ? "Результати імпорту" : "Рядки з Excel"} headers={headers}
          rows={rows.map((row) => {
            const draft = (report ? row.work : row.draft) || {};
            const source = row.source_values || {};
            const expense = isHistoricalExpense(row);
            const entity = row.entity_id || row.execution_work_id || draft.existing_id;
            return { id: row.excel_row, cells: [
              row.excel_row, draft.activity_date, <>{draft.employee_id ? source["Користувач"] || draft.employee_id : source["Користувач"] ? `${source["Користувач"]} · Потрібне зіставлення` : "Не зазначено"}
                {draft.employee_active === false && <small className="block">Неактивний співробітник</small>}</>,
              draft.project_id ? <Link className={linkClass} to={`/projects/${draft.project_id}`}>{source["Проєкт"] || "Відкрити проєкт"}</Link> : "Без проєкту",
              draft.client_id ? <Link className={linkClass} to={`/clients/${draft.client_id}`}>{source["Клієнт"] || "Відкрити клієнта"}</Link> : "Без клієнта",
              <span className="whitespace-pre-wrap">{draft.description ?? "Не зазначено"}</span>, expense ? "Витрата" : draft.activity_type_name,
              expense ? "—" : activityDuration(draft.duration_seconds), <>{expense ? "—" : activityDuration(draft.rounded_seconds)}{draft.fixed_fee && <small className="block">Фіксована плата</small>}</>,
              draft.historical_invoice, <>{rowStates[row.status]}{row.warnings?.length > 0 && <small className="block">Попереджень: {row.warnings.length}</small>}</>,
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setSelected(row)}>Деталі</Button>
                {row.expense_id && <Link className={linkClass} to="/finances/expenses">До витрат</Link>}
                {!expense && entity && <Link className={linkClass} to={`/activities/${entity}`}>Відкрити активність</Link>}
              </div>,
            ] };
          })} />
        <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />
      </>;
    }}</QueryState>
    {selected && <ActivityImportRowDialog id={id} row={selected} report={report} busy={busy}
      editable={!report && editable && !["imported", "already_imported"].includes(selected.status)}
      onClose={() => setSelected(null)} onSave={async (override) => {
        // Reopening the row after any refetch prevents resubmitting an old replacement override.
        if (selected !== query.data?.items.find(({ excel_row }) => excel_row === selected.excel_row)) {
          setSelected(null);
          return;
        }
        await onSave("override", { override }, selected.excel_row);
        setSelected(null);
      }} />}
  </Card>;
}

function Reconciliation({ report, statistics }) {
  const [showEmployees, setShowEmployees] = useState(false);
  const progress = report.progress;
  const source = statistics?.seconds?.source;
  const employees = Object.entries(statistics?.seconds || {}).filter(([key]) => key.startsWith("employee:"));
  const created = report.activity_seconds?.imported;
  const existing = report.activity_seconds?.already_imported;
  const skipped = report.activity_seconds?.skipped;
  const totals = (key) => (created?.[key] ?? 0) + (existing?.[key] ?? 0);
  const comparisons = [
    ["Активності", "rows", String], ["Фактичний час", "actual", activityDuration], ["Округлений час", "rounded", activityDuration],
  ];
  return <>
    <Metrics entries={[
      ["Вихідні записи", progress.total_rows], ["Створено", progress.created], ["Уже імпортовано", progress.already_imported],
      ["Виключено", progress.skipped], ["Конфлікти", progress.conflicts], ["Помилки", progress.errors],
      ["Фіксована плата в партії", statistics?.counts?.fixed_fee ?? 0],
      ["З історичним інвойсом у партії", statistics?.counts?.invoiced ?? 0],
      ["Без проєкту в партії", statistics?.counts?.without_project_id ?? 0],
      ["Без завдання в партії", statistics?.counts?.without_task_id ?? 0],
      ["Створено · фактичний час", activityDuration(created?.actual ?? 0)],
      ["Створено · округлений час", activityDuration(created?.rounded ?? 0)],
    ]} />
    {source && <>
      <h4 className="font-semibold">Контрольна звірка</h4>
      <ImportResponsiveTable label="Контрольна звірка" headers={["Показник", "Вихідні дані", "Імпортовано з урахуванням наявних", "Виключено", "Різниця після виключень"]}
        rows={comparisons.map(([label, key, format]) => ({ id: key, cells: [
          label, format(source[key]), format(totals(key)), format(skipped?.[key] ?? 0), format(source[key] - totals(key) - (skipped?.[key] ?? 0)),
        ] }))} />
    </>}
    {!!employees.length && <Button variant="outline" aria-expanded={showEmployees} onClick={() => setShowEmployees(!showEmployees)}>
      {showEmployees ? "Приховати підготовлені дані за співробітниками" : "Підготовлені дані за співробітниками"}
    </Button>}
    {showEmployees && <ImportResponsiveTable label="Підготовлені дані за співробітниками"
      headers={["Співробітник", "Рядки партії", "Фактичний час", "Округлений час"]}
      rows={employees.map(([key, values]) => {
        const employee = key.slice("employee:".length);
        return { id: key, cells: [
          employee === "None" ? "Не зіставлено" : <ReportEntityName type="users" id={employee} />,
          values.rows, activityDuration(values.actual), activityDuration(values.rounded),
        ] };
      })} />}
  </>;
}
