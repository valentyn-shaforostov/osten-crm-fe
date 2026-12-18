import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/field";
import { TablePagination } from "@/components/ui/table-pagination";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { eventDateTime } from "@/features/events/utils/eventLabels";
import { deleteWorkImport, listImports, readImport, writeImport } from "./api";
import { runImport } from "./execution";
import { ImportNavigation } from "./ImportNavigation";
import { batchStates, canAccessWorkImports, importError, importPanel, linkClass, pageSize, terminal, uuidPattern, workExecutePermission, workImportsPath } from "./model";
import { useImportRead } from "./queries";
import { ImportResponsiveTable, Metrics, QueryState } from "./shared";
import { UploadForm } from "./UploadForm";
import { WorkMappings, WorkRows } from "./WorkReview";
import { workInFlight, workMetrics, workTimezone } from "./workModel";

const historyKey = ["imports", "work-history"];

export function WorkImportsPage() {
  const { hasPermission } = useAuth();
  const { batchId } = useParams();
  if (!canAccessWorkImports(hasPermission)) return <Navigate to="/forbidden" replace />;
  if (batchId && !uuidPattern.test(batchId)) return <Navigate to={workImportsPath} replace />;
  return <section className="min-w-0 space-y-5">
    <ImportNavigation kind="tasks_events" />
    {batchId ? <WorkBatch key={batchId} id={batchId} canExecute={hasPermission(workExecutePermission)} /> : <WorkHistory canExecute={hasPermission(workExecutePermission)} />}
  </section>;
}

function WorkHistory({ canExecute }) {
  const [upload, setUpload] = useState(false);
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: [...historyKey, page],
    queryFn: ({ signal }) => listImports("tasks_events", page, pageSize, signal),
    retry: false,
  });
  return <>
    <Button onClick={() => setUpload(true)}>Імпортувати завдання та події</Button>
    {upload && <UploadForm kind="tasks-events" basePath={workImportsPath} onClose={() => setUpload(false)} />}
    <Card className={importPanel}><h3 className="section-title">Історія імпорту</h3>
      <QueryState query={query}>{(data) => <>
        <ImportResponsiveTable label="Партії завдань і подій" headers={["Файл", "Джерело", "Завантажено", "Записів", "Завдань", "Подій", "Стан", "Прогрес", "Дія"]}
          rows={data.items.map((batch) => ({
            id: batch.id,
            cells: [batch.filename, batch.source, eventDateTime(batch.created_at), batch.statistics?.total_rows,
              batch.statistics?.tasks, batch.statistics?.events, batchStates[batch.status],
              canExecute && (workInFlight(batch.status) || terminal.has(batch.status)) ? <HistoryProgress id={batch.id} /> : "—",
              <Link className={linkClass} to={`${workImportsPath}/${batch.id}`}>{terminal.has(batch.status) && canExecute ? "Переглянути звіт" : workInFlight(batch.status) ? "Продовжити" : "Відкрити"}</Link>],
          }))} />
        <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />
      </>}</QueryState>
    </Card>
  </>;
}

function HistoryProgress({ id }) {
  const [open, setOpen] = useState(false);
  const query = useImportRead(id, "progress", undefined, open);
  if (!open) return <Button variant="ghost" onClick={() => setOpen(true)}>Показати</Button>;
  return <QueryState query={query}>{(data) => <span className="whitespace-nowrap">{data.processed} / {data.total_rows} · Помилки: {data.errors}</span>}</QueryState>;
}

function WorkBatch({ id, canExecute }) {
  const query = useImportRead(id, "");
  return <QueryState query={query}>{(batch) => batch.kind === "tasks_events"
    ? <WorkBatchContent id={id} batch={batch} canExecute={canExecute} />
    : <Navigate to={workImportsPath} replace />}</QueryState>;
}

function WorkBatchContent({ id, batch, canExecute }) {
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState("");
  const [dialog, setDialog] = useState("");
  const [panel, setPanel] = useState(null);
  const lock = useRef(null);
  const stats = useImportRead(id, "statistics");
  useEffect(() => () => lock.current?.abort(), []);

  async function refresh() {
    await Promise.all([
      cache.invalidateQueries({ queryKey: ["imports", id] }),
      cache.invalidateQueries({ queryKey: historyKey }),
    ]);
  }

  async function operate(action, values, row) {
    if (lock.current) return false;
    const controller = new AbortController();
    lock.current = controller;
    setBusy(action);
    setNotice(null);
    try {
      if (action === "delete") {
        await deleteWorkImport(id, batch.revision);
        await cache.invalidateQueries({ queryKey: historyKey });
        if (!controller.signal.aborted) navigate(workImportsPath, { replace: true });
        return true;
      }
      if (action === "execute") {
        const latest = await readImport(id, "progress", undefined, controller.signal);
        const update = (data) => cache.setQueryData(["imports", id, "progress", undefined], data);
        update(latest);
        setPanel(null);
        const result = await runImport(id, latest, { signal: controller.signal, onProgress: update });
        if (controller.signal.aborted) return false;
        if (result.paused) setNotice({ kind: "error", text: result.conflict
          ? "Партія змінилася. Перевірте поточний стан перед продовженням."
          : "Виконання призупинено. Перевірте прогрес і продовжіть імпорт." });
        await refresh();
        await cache.invalidateQueries({
          predicate: ({ queryKey: [key] }) => ["tasks", "events", "calendar", "dashboard", "projects", "clients", "reports"].includes(key),
        });
        return true;
      }
      const { data } = await writeImport(id, action, batch.revision, values, row);
      if (controller.signal.aborted) return false;
      cache.setQueryData(["imports", id, "", undefined], data);
      await refresh();
      if (action === "confirm" && data.status === "needs_mapping") setPanel("exceptions");
      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        setNotice({ kind: "error", text: error.status === 409
          ? "Партія змінилася. Перевірте оновлені дані перед повторним збереженням."
          : importError(error) });
        if (error.status === 409 || action === "execute") await refresh();
      }
      return false;
    } finally {
      lock.current = null;
      if (!controller.signal.aborted) setBusy("");
    }
  }

  const state = batch.status;
  const active = workInFlight(batch.status);
  const report = canExecute && (panel === "report" || (panel === null && terminal.has(state)));
  const allowEdit = !active && batch.status !== "completed" && !busy;
  const ready = batch.status === "ready" && stats.data;
  return <>
    <Link to={workImportsPath} className={linkClass}>До історії імпорту</Link>
    <Card className={importPanel}>
      <h3 className="section-title wrap-anywhere">{batch.filename}</h3>
      <p className="text-sm text-copy-muted">{batchStates[state]} · {batch.source}</p>
      <p className="text-sm">Часовий пояс подій: {stats.data?.timezone || workTimezone}</p>
      <Notice kind={notice?.kind}>{notice?.text}</Notice>
      <QueryState query={stats}>{(data) => <>
        <Metrics entries={workMetrics(data)} />
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <p>Завдання · Завершені {data.counts?.task_completed ?? "—"} · Скасовані {data.counts?.task_canceled ?? "—"} · В роботі {data.counts?.task_in_progress ?? "—"} · На перевірці {data.counts?.task_in_review ?? "—"}</p>
          <p>Події · Завершені {data.counts?.event_completed ?? "—"} · Скасовані {data.counts?.event_canceled ?? "—"}</p>
        </div>
      </>}</QueryState>
      <div className="flex flex-wrap gap-2">
        {ready && canExecute && <Button disabled={Boolean(busy)} onClick={() => setDialog("confirm")}>Підтвердити імпорт</Button>}
        {canExecute && active && <Button disabled={Boolean(busy)} onClick={() => operate("execute")}>{busy === "execute" ? "Імпортуємо…" : batch.status === "confirmed" ? "Виконати імпорт" : "Продовжити імпорт"}</Button>}
        {!canExecute && active && <p className="text-sm text-copy-muted">Для виконання потрібен дозвіл на імпорт завдань і подій.</p>}
        {!active && batch.status !== "completed" && <Button variant="outline" disabled={Boolean(busy)} onClick={() => operate("auto-prepare")}>Повторно підготувати дані</Button>}
        {!active && <Button variant="outline" disabled={Boolean(busy)} onClick={() => setDialog("delete")}>Видалити тимчасові дані імпорту</Button>}
      </div>
    </Card>
    {canExecute && (active || terminal.has(state)) && <WorkProgress id={id} />}
    <div className="flex flex-wrap gap-2">
      <Button variant={panel === "preview" ? "default" : "outline"} onClick={() => setPanel("preview")}>Попередній перегляд</Button>
      {Boolean(stats.data?.unresolved_rows || stats.data?.needs_mapping_rows || stats.data?.invalid_rows) && <Button variant={panel === "exceptions" ? "default" : "outline"} onClick={() => setPanel("exceptions")}>Переглянути невирішені питання</Button>}
      {!active && batch.status !== "completed" && <Button variant={panel === "mappings" ? "default" : "outline"} onClick={() => setPanel("mappings")}>Зіставлення груп</Button>}
      {canExecute && terminal.has(state) && <Button variant={report ? "default" : "outline"} onClick={() => setPanel("report")}>Звіт</Button>}
    </div>
    {panel === "mappings" ? <WorkMappings id={id} disabled={!allowEdit} onSave={operate} />
      : <WorkRows key={report ? "report" : panel === "exceptions" ? "exceptions" : "preview"} id={id} report={report} exceptions={panel === "exceptions"} editable={allowEdit} onSave={operate} />}
    <ConfirmDialog open={dialog === "confirm"} title="Підтвердити імпорт?"
      description={ready && `Буде створено ${ready.create_tasks} завдань і ${ready.create_events} подій. Уже імпортовано: ${ready.already_imported}. Виключено: ${ready.skipped_rows}. Потребують уточнення: ${ready.unresolved_rows}.`}
      confirmLabel="Підтвердити" onClose={() => setDialog("")} onConfirm={() => { setDialog(""); operate("confirm"); }} />
    <ConfirmDialog open={dialog === "delete"} title="Видалити тимчасові дані імпорту?"
      description="Попередній перегляд, рішення оператора та звіт цієї партії буде видалено. Створені завдання, події та їхня постійна історія походження залишаться у CRM."
      confirmLabel="Видалити тимчасові дані" danger onClose={() => setDialog("")} onConfirm={() => { setDialog(""); operate("delete"); }} />
  </>;
}

function WorkProgress({ id }) {
  const query = useImportRead(id, "progress");
  return <QueryState query={query}>{(progress) => <Card className={importPanel}>
    <h3 className="section-title">Прогрес імпорту</h3>
    <progress className="h-3 w-full accent-lime-dark" aria-label="Оброблено записів" value={progress.processed} max={progress.total_rows || 1} />
    <Metrics entries={[
      ["Оброблено", progress.processed], ["Створено завдань", progress.created_tasks], ["Створено подій", progress.created_events],
      ["Уже імпортовано", progress.already_imported], ["Пропущено", progress.skipped], ["Конфлікти", progress.conflicts],
      ["Помилки", progress.errors], ["Залишилося", progress.remaining],
    ]} />
    {workInFlight(progress.status) && <p className="text-sm text-copy-muted">Якщо закрити сторінку, наступні порції можуть зупинитися. Оброблені записи збережено.</p>}
    {progress.requires_confirmation && <p className="text-sm">Перевірте дані партії та підтвердьте імпорт.</p>}
  </Card>}</QueryState>;
}
