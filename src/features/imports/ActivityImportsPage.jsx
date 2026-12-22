import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/field";
import { TablePagination } from "@/components/ui/table-pagination";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { activityDuration } from "@/features/activities/utils/activity";
import { eventDateTime } from "@/features/events/utils/eventLabels";
import { deleteActivityImport, listImports, readImport, readImportPages, writeImport } from "./api";
import { runImport } from "./execution";
import { ImportNavigation } from "./ImportNavigation";
import { batchStates, importError, importPanel, linkClass, pageSize, terminal, uuidPattern } from "./model";
import { useImportRead } from "./queries";
import { ImportResponsiveTable, Metrics, QueryState } from "./shared";
import { UploadForm } from "./UploadForm";
import { ActivityMappings } from "./ActivityMappings";
import { ActivityImportRows } from "./ActivityImportRows";
import { activityExecutePermission, activityImportInFlight, activityImportMetrics, activityImportsPath, canAccessActivityImports, isHistoricalExpense } from "./activityModel";

export function ActivityImportsPage() {
  const { hasPermission } = useAuth();
  const { batchId } = useParams();
  if (!canAccessActivityImports(hasPermission)) return <Navigate to="/forbidden" replace />;
  if (batchId && !uuidPattern.test(batchId)) return <Navigate to={activityImportsPath} replace />;
  return <section className="min-w-0 space-y-5">
    <ImportNavigation kind="activities" />
    {batchId ? <ActivityBatch key={batchId} id={batchId} executeAllowed={hasPermission(activityExecutePermission)} /> : <ActivityHistory />}
  </section>;
}

function ActivityHistory() {
  const [upload, setUpload] = useState(false);
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["imports", "activity-history", page],
    queryFn: ({ signal }) => listImports("activities", page, pageSize, signal),
    retry: false,
  });
  return <>
    <Button onClick={() => setUpload(true)}>Імпортувати активності</Button>
    {upload && <UploadForm kind="activities" basePath={activityImportsPath} onClose={() => setUpload(false)} />}
    <Card className={importPanel}>
      <h3 className="section-title">Історія імпорту активностей</h3>
      <QueryState query={query}>{({ items, total }) => <>
        <ImportResponsiveTable label="Партії активностей" headers={["Файл", "Джерело", "Завантажено", "Активностей", "Стан", "Дія"]}
          rows={items.map((item) => ({
            id: item.id,
            cells: [item.filename, item.source, eventDateTime(item.created_at), item.statistics?.total_rows, batchStates[item.status],
              <Link className={linkClass} to={`${activityImportsPath}/${item.id}`}>{activityImportInFlight(item.status) ? "Продовжити" : "Відкрити"}</Link>],
          }))} />
        <TablePagination page={page} pageSize={pageSize} total={total} onPage={setPage} />
      </>}</QueryState>
    </Card>
  </>;
}

function ActivityBatch({ id, executeAllowed }) {
  const query = useImportRead(id, "");
  return <QueryState query={query}>{(batch) => batch.kind === "activities"
    ? <ActivityBatchContent batch={batch} executeAllowed={executeAllowed} />
    : <Navigate to={activityImportsPath} replace />}</QueryState>;
}

function ActivityBatchContent({ batch, executeAllowed }) {
  const id = batch.id;
  const cache = useQueryClient();
  const navigate = useNavigate();
  const { state: navigationState } = useLocation();
  const lock = useRef(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState("");
  const [panel, setPanel] = useState(null);
  const progressKey = ["imports", id, "progress", undefined];
  const active = activityImportInFlight(batch.status);
  const done = terminal.has(batch.status);
  const editable = !active && !done;
  const reportAllowed = executeAllowed && done;
  const stats = useImportRead(id, "statistics");
  const progress = useImportRead(id, "progress", undefined, executeAllowed && (active || done) && busy !== "execute");
  useEffect(() => () => lock.current?.controller.abort(), []);

  async function operate(action, values, row) {
    if (lock.current) return false;
    const controller = new AbortController();
    lock.current = { controller, stopped: false };
    setBusy(action);
    setNotice("");
    const refresh = () => cache.invalidateQueries({ queryKey: ["imports", id] });
    try {
      if (action === "delete") {
        await deleteActivityImport(id, batch.revision);
        await cache.invalidateQueries({ queryKey: ["imports", "activity-history"] });
        navigate(activityImportsPath);
        return true;
      }
      if (action === "execute") {
        const update = (value) => cache.setQueryData(progressKey, value);
        const latest = await readImport(id, "progress", undefined, controller.signal);
        update(latest);
        const result = await runImport(id, latest, {
          signal: controller.signal, onProgress: update, recover: true,
        });
        if (lock.current.stopped) setNotice("Виконання в цій вкладці зупинено. Можна продовжити з поточного стану.");
        else if (result.conflict) setNotice("Дані імпорту змінилися. Перевірте оновлений стан і повторіть дію.");
        else if (result.paused) setNotice("Виконання призупинено. Перевірте прогрес і продовжіть імпорт.");
        setPanel(null);
        return true;
      }
      if (action === "approve-expenses") {
        const rows = await readImportPages(id, "preview", { status: "needs_mapping" }, controller.signal);
        const latest = await readImport(id, "", undefined, controller.signal);
        if (latest.revision !== batch.revision) {
          setNotice("Дані імпорту змінилися. Перевірте оновлений стан і повторіть дію.");
          return false;
        }
        let revision = batch.revision;
        for (const expense of rows.filter((item) =>
          item.status === "needs_mapping" && isHistoricalExpense(item) &&
          item.blocking_issues?.length === 1 &&
          item.blocking_issues[0].code === "historical_expense_requires_approval")) {
          controller.signal.throwIfAborted();
          const { data } = await writeImport(id, "override", revision, {
            override: { ...expense.override, approve_expense: true },
          }, expense.excel_row);
          revision = data.revision;
        }
        setPanel("preview");
        return true;
      }
      const { data } = await writeImport(id, action, batch.revision, values, row);
      cache.setQueryData(["imports", id, "", undefined], data);
      if (action === "auto-prepare" && done && !terminal.has(data.status)) setPanel("preview");
      if (action === "confirm" && data.status !== "confirmed") {
        setNotice("Сервер не підтвердив партію. Перевірте актуальні відповідності та винятки.");
        setPanel("mappings");
      }
      return true;
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error.status === 409
        ? "Дані імпорту змінилися. Перевірте оновлений стан і повторіть дію."
        : importError(error));
      return false;
    } finally {
      if (!controller.signal.aborted || lock.current.stopped) {
        await refresh();
        if (action === "execute") {
          await cache.invalidateQueries({ predicate: ({ queryKey }) =>
            ["activities", "activity-types", "time-entries", "tasks", "events", "dashboard", "projects", "clients", "reports", "finances"].includes(queryKey[0]),
          });
        }
        setBusy("");
      }
      lock.current = null;
    }
  }

  const currentPanel = panel ?? (reportAllowed ? "report" : editable ? "mappings" : "preview");
  const ready = batch.status === "ready" && stats.data;
  return <>
    <Link to={activityImportsPath} className={linkClass}>До історії імпорту</Link>
    <Card className={importPanel}>
      <h3 className="section-title wrap-anywhere">{batch.filename}</h3>
      <p className="text-sm text-copy-muted">{batchStates[batch.status]} · {batch.source}</p>
      {navigationState?.upload === "repeat" && <Notice>Відкрито наявну партію для цього файлу.</Notice>}
      <Notice kind="error">{notice}</Notice>
      <QueryState query={stats}>{(data) => <Metrics entries={[
        ...activityImportMetrics(data), ["Фактичний час", activityDuration(data.seconds?.all?.actual)],
        ["Округлений час", activityDuration(data.seconds?.all?.rounded)],
      ]} />}</QueryState>
      <div className="flex flex-wrap gap-2">
        {ready && executeAllowed && <Button disabled={!!busy} onClick={() => setDialog("confirm")}>Підтвердити імпорт</Button>}
        {active && executeAllowed && <Button disabled={!!busy} onClick={() => operate("execute")}>
          {busy === "execute" ? "Імпортуємо…" : batch.status === "confirmed" ? "Виконати імпорт" : "Продовжити імпорт"}
        </Button>}
        {busy === "execute" && <Button variant="outline" onClick={() => {
          if (!lock.current) return;
          lock.current.stopped = true;
          lock.current.controller.abort();
        }}>Зупинити в цій вкладці</Button>}
        {editable && <Button variant="outline" disabled={!!busy} onClick={() => operate("auto-prepare")}>Оновити автоматичні відповідності</Button>}
        {editable && executeAllowed && Boolean(stats.data?.needs_mapping_rows) &&
          <Button variant="outline" disabled={!!busy} onClick={() => setDialog("approve-expenses")}>
            {busy === "approve-expenses" ? "Погоджуємо витрати…" : "Погодити історичні витрати"}
          </Button>}
        {done && executeAllowed && <Button variant="outline" disabled={!!busy} onClick={() => operate("auto-prepare")}>Підготувати решту рядків</Button>}
        {!active && <Button variant="outline" disabled={!!busy} onClick={() => setDialog("delete")}>Видалити тимчасові дані</Button>}
      </div>
    </Card>
    {executeAllowed && (active || done) && <QueryState query={progress}>{(data) => <ActivityProgress data={data} />}</QueryState>}
    {busy !== "execute" && <>
      <div className="flex flex-wrap gap-2">
        {[
          editable && ["mappings", "Зіставлення груп"], editable && ["duplicates", "Потенційні дублікати"],
          ["preview", "Попередній перегляд"], reportAllowed && ["report", "Звіт"],
        ].filter(Boolean).map(([key, label]) => <Button key={key} variant={currentPanel === key ? "default" : "outline"} onClick={() => setPanel(key)}>{label}</Button>)}
      </div>
      {currentPanel === "mappings" ? <ActivityMappings id={id} revision={batch.revision} disabled={!!busy} onSave={operate} />
        : <ActivityImportRows key={currentPanel} id={id} mode={currentPanel} statistics={stats.data} editable={editable} busy={!!busy} onSave={operate} />}
    </>}
    <ConfirmDialog open={dialog === "approve-expenses"} title="Погодити історичні витрати?" confirmLabel="Погодити витрати"
      description="Буде погоджено всі витрати цієї партії, які очікують лише погодження. Імпорт запускається окремо."
      onClose={() => setDialog("")} onConfirm={() => { setDialog(""); operate("approve-expenses"); }} />
    <ConfirmDialog open={dialog === "confirm"} title="Підтвердити імпорт?" confirmLabel="Підтвердити імпорт"
      description={ready && `Готові історичні записи: ${ready.ready_rows}. Уже імпортовано: ${ready.already_imported}. Виключено: ${ready.skipped_rows}. Фактичний час: ${activityDuration(ready.seconds?.ready?.actual)}. Округлений час: ${activityDuration(ready.seconds?.ready?.rounded)}. Імпорт не створює рахунків, платежів і активних таймерів.`}
      onClose={() => setDialog("")} onConfirm={() => { setDialog(""); operate("confirm"); }} />
    <ConfirmDialog open={dialog === "delete"} title="Видалити тимчасові дані партії?" confirmLabel="Видалити тимчасові дані" danger
      description="Попередній перегляд, рішення та звіт партії буде видалено. Створені активності й витрати та історія їхнього походження залишаться в CRM."
      onClose={() => setDialog("")} onConfirm={() => { setDialog(""); operate("delete"); }} />
  </>;
}

function ActivityProgress({ data }) {
  const percent = data.total_rows ? Math.floor(data.processed * 100 / data.total_rows) : 0;
  return <Card className={importPanel}>
    <h3 className="section-title">Імпорт активностей</h3>
    <p aria-live="polite">Оброблено {data.processed} із {data.total_rows} · {percent}%</p>
    <progress className="h-3 w-full accent-lime-dark" aria-label="Прогрес імпорту" value={data.processed} max={data.total_rows || 1} />
    <Metrics entries={[
      ["Залишилося", data.remaining], ["Створено", data.created], ["Уже імпортовано", data.already_imported],
      ["Виключено", data.skipped], ["Помилки", data.errors], ["Конфлікти", data.conflicts],
    ]} />
    {activityImportInFlight(data.status) && <p className="text-sm text-copy-muted">Залиште вкладку відкритою для надсилання наступних порцій. Уже оброблені записи збережено.</p>}
    {data.requires_confirmation && <p>Перевірте відповідності та підтвердьте партію ще раз.</p>}
  </Card>;
}
