import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/field";
import { TablePagination } from "@/components/ui/table-pagination";
import { clientQueryKeys } from "@/features/clients/hooks/useClients";
import { deleteClientImport, listImports, readImport, writeImport } from "./api";
import { ClientImportPreview, ClientImportReport } from "./ClientImportRows";
import { ClientRowEditor } from "./ClientRowEditor";
import { runImport } from "./execution";
import { ImportNavigation } from "./ImportNavigation";
import { useImportRead } from "./queries";
import { ImportResponsiveTable, Metrics, QueryState } from "./shared";
import { UploadForm } from "./UploadForm";
import {
  batchStates, canAccessClientImports, clientExecutePermission, clientImportsPath,
  importError, importPanel, linkClass, pageSize, terminal, touch, uuidPattern,
} from "./model";

const financialNote = "Історичні фінансові дані збережено для подальшого перенесення. Рахунки та платежі не створюються.";
const active = new Set(["confirmed", "importing"]);
const steps = { preview: "Попередній перегляд", confirm: "Підтвердження", progress: "Виконання", report: "Звіт" };
const typeMetrics = (stats) => [
  ["Фізичні особи", stats.individual], ["ФОП", stats.sole_proprietor], ["Юридичні особи", stats.legal_entity],
];
const planMetrics = (stats) => [
  ["Буде створено клієнтів", stats.new_clients], ["Наявні клієнти", stats.existing_clients],
  ["Уже імпортовано", stats.already_imported], ["Потребують уточнення", stats.exception_rows], ["Виключено", stats.skipped_rows],
];

export function ClientImportsPage() {
  const { hasPermission } = useAuth();
  const { batchId } = useParams();
  if (!canAccessClientImports(hasPermission)) return <Navigate to="/forbidden" replace />;
  const canExecute = hasPermission(clientExecutePermission);
  const canCreate = hasPermission("clients.create");
  if (!batchId) return <ClientImportHistory canExecute={canExecute} />;
  if (!uuidPattern.test(batchId)) return <Navigate to={clientImportsPath} replace />;
  return <ClientBatch key={batchId} id={batchId} canExecute={canExecute} canCreate={canCreate} />;
}

function ClientImportHistory({ canExecute }) {
  const [page, setPage] = useState(1);
  const [upload, setUpload] = useState(false);
  const history = useQuery({
    queryKey: ["imports", "client-history", page], retry: false,
    queryFn: ({ signal }) => listImports("clients", page, pageSize, signal),
  });
  return <section className="min-w-0 space-y-4">
    <ImportNavigation kind="clients" />
    <Card className={importPanel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="section-title">Історія імпорту клієнтів</h3>
        {!upload && <Button className={touch} onClick={() => setUpload(true)}>Імпортувати клієнтів</Button>}
      </div>
      {upload && <UploadForm kind="clients" basePath={clientImportsPath} onClose={() => setUpload(false)} />}
      <QueryState query={history}>{(data) => <>
        <ImportResponsiveTable label="Партії імпорту клієнтів" headers={["Файл", "Джерело", "Завантажено", "Рядків", "Стан", "Прогрес", "Дії"]}
          rows={data.items.map((batch) => {
            const url = `${clientImportsPath}/${batch.id}`;
            return { id: batch.id, cells: [
              batch.filename, batch.source, new Date(batch.created_at).toLocaleString("uk-UA"), batch.statistics.total_rows,
              batchStates[batch.status], <HistoryProgress batch={batch} enabled={canExecute} />,
              <div className="flex flex-wrap gap-3">
                <Link className={linkClass} to={url}>{active.has(batch.status) ? "Продовжити" : "Відкрити"}</Link>
                {canExecute && terminal.has(batch.status) && <Link className={linkClass} to={`${url}?step=report`}>Переглянути звіт</Link>}
              </div>,
            ] };
          })} />
        <TablePagination page={data.page} pageSize={data.page_size} total={data.total} onPage={setPage} />
      </>}</QueryState>
    </Card>
  </section>;
}

function HistoryProgress({ batch, enabled }) {
  const progress = useImportRead(batch.id, "progress", undefined, enabled && (active.has(batch.status) || terminal.has(batch.status)));
  const data = progress.data;
  return data ? <span>{data.processed ?? (data.total_rows - data.remaining)} / {data.total_rows} · створено {data.created} · помилок {data.errors}</span> : "—";
}

function ClientBatch({ id, canExecute, canCreate }) {
  const cache = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [pending, setPending] = useState("");
  const [notice, setNotice] = useState(null);
  const [remove, setRemove] = useState(false);
  const [editor, setEditor] = useState(null);
  const [conflict, setConflict] = useState(false);
  const lock = useRef(null);
  const batchQuery = useImportRead(id, "", undefined);
  const batch = batchQuery.data?.kind === "clients" ? batchQuery.data : undefined;
  const progressKey = ["imports", id, "progress", undefined];
  const progressQuery = useImportRead(id, "progress", undefined, canExecute && Boolean(batch));
  const progress = progressQuery.data;
  const status = progress && (!batch || progress.revision >= batch.revision) ? progress.status : batch?.status;
  const availableSteps = [
    "preview", "confirm",
    ...(canExecute ? ["progress", "report"] : []),
  ];
  const defaultStep = canExecute && terminal.has(status) ? "report"
    : canExecute && active.has(status) ? "progress" : "preview";
  const step = availableSteps.includes(params.get("step")) ? params.get("step") : defaultStep;
  const statistics = useImportRead(id, "statistics", undefined, Boolean(batch) && (step === "preview" || step === "confirm"), batch?.revision);
  const stats = statistics.data ?? batch?.statistics;
  const canEdit = Boolean(batch) && !active.has(status) && status !== "completed";
  const canStart = canExecute && (canCreate || stats?.new_clients === 0);
  const needsConfirmation = active.has(status) ? false : status === "ready" ||
    (["partially_completed", "execution_failed"].includes(status) && progress?.requires_confirmation);
  const go = (next, filter = "") => setParams(filter ? { step: next, filter } : { step: next });

  useEffect(() => () => lock.current?.abort(), []);
  useEffect(() => {
    if (pending !== "execute" && pending !== "confirm") return;
    function warn(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  async function refresh() {
    await Promise.all([
      cache.invalidateQueries({ queryKey: ["imports", id] }),
      cache.invalidateQueries({ queryKey: ["imports", "client-history"] }),
    ]);
  }

  async function execute(revision, controller) {
    setPending("execute");
    try {
      const latest = await readImport(id, "progress", undefined, controller.signal);
      if (controller.signal.aborted) return;
      cache.setQueryData(progressKey, latest);
      const result = latest.revision === revision
        ? await runImport(id, latest, { signal: controller.signal, onProgress: (current) => cache.setQueryData(progressKey, current) })
        : { paused: true, conflict: true };
      if (controller.signal.aborted) return;
      const current = cache.getQueryData(progressKey);
      if (terminal.has(current?.status)) go("report");
      else if (current?.status === "needs_mapping") go("preview", "exceptions");
      if (result.paused) setNotice({ kind: "error", text: result.conflict
        ? "Стан партії змінився. Перевірте актуальний прогрес перед продовженням."
        : "Виконання призупинено. Перевірте прогрес і продовжіть імпорт." });
    } finally {
      await Promise.all([
        refresh(),
        cache.invalidateQueries({ queryKey: clientQueryKeys.lists() }),
        cache.invalidateQueries({ queryKey: ["import-directory", "client"] }),
      ]);
    }
  }

  async function act(action, revision, values, row) {
    if (lock.current) return false;
    const controller = new AbortController();
    lock.current = controller;
    setNotice(null);
    setPending(action);
    try {
      if (action === "execute") {
        await execute(revision, controller);
      } else if (action === "delete") {
        await deleteClientImport(id, revision);
        await refresh();
        if (!controller.signal.aborted) navigate(clientImportsPath, { replace: true });
      } else {
        const { data } = await writeImport(id, action, revision, values, row);
        if (controller.signal.aborted) return false;
        cache.setQueryData(["imports", id, "", undefined], data);
        await refresh();
        if (controller.signal.aborted) return false;
        if (action === "confirm" && data.status === "confirmed" && data.confirmed_at) {
          go("progress");
          await execute(data.revision, controller);
        } else if (action === "confirm") {
          go("preview", data.statistics.exception_rows ? "exceptions" : "");
          setNotice({ kind: "error", text: "План змінився. Перевірте оновлені дані та підтвердьте партію повторно." });
        } else if (action === "auto-prepare") {
          go("preview");
          setNotice({ text: "Дані підготовлено повторно." });
        }
      }
      return !controller.signal.aborted;
    } catch (error) {
      if (controller.signal.aborted) return false;
      if (error.status === 409) {
        setRemove(false);
        if (editor) setConflict(true);
        await refresh();
        setNotice({ kind: "error", text: "Партію змінено. Перевірте оновлені дані перед повторною дією." });
      } else {
        if (action === "delete") setRemove(false);
        setNotice({ kind: "error", text: importError(error) });
      }
      return false;
    } finally {
      lock.current = null;
      if (!controller.signal.aborted) setPending("");
    }
  }

  if (batchQuery.data && !batch) return <Navigate to={`/settings/imports/${id}`} replace />;
  if (!batch) return <QueryState query={batchQuery}>{() => null}</QueryState>;
  return <section className="min-w-0 space-y-4 [&_button]:whitespace-normal">
    <Link to={clientImportsPath} className={linkClass}>До історії імпорту клієнтів</Link>
    <Card className={importPanel}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="section-title break-all">{batch.filename}</h2>
          <p className="break-all text-sm text-copy-muted">{batch.source} · {new Date(batch.created_at).toLocaleString("uk-UA")}</p>
          {status && <p className="text-sm font-semibold">{batchStates[status]}</p>}
        </div>
        {!active.has(status) && <Button className={touch} variant="outline" disabled={Boolean(pending)}
          onClick={() => setRemove(true)}>Видалити тимчасові дані імпорту</Button>}
      </div>
    </Card>
    {location.state?.upload && <Notice>{location.state.upload === "repeat" ? "Відкрито наявну партію цього файлу." : "Книгу завантажено. Сервер автоматично підготував дані."}</Notice>}
    <Notice kind={notice?.kind}>{notice?.text}</Notice>
    <nav className="flex flex-wrap gap-2" aria-label="Етапи імпорту">
      {availableSteps.map((next) => <Button key={next} className={touch} variant={step === next ? "default" : "outline"}
        aria-current={step === next ? "step" : undefined} disabled={Boolean(pending)} onClick={() => go(next)}>{steps[next]}</Button>)}
    </nav>
    {step === "preview" && batch && <Card className={importPanel}>
      {stats && <>
        <Metrics className="lg:grid-cols-4" entries={[["Усього записів", stats.total_rows], ["Готові до імпорту", stats.ready_rows], ...planMetrics(stats)]} />
        <details className="space-y-3"><summary className="cursor-pointer font-semibold">Додаткова статистика</summary>
          <Metrics entries={[...typeMetrics(stats), ["Без відповідального", stats.without_employee],
            ["Без податкового номера", stats.without_tax], ["З історичною передплатою", stats.with_advance]]} />
        </details>
        <div className="flex flex-wrap gap-2">
          {stats.exception_rows > 0 && <Button onClick={() => go("preview", "exceptions")} disabled={Boolean(pending)}>Переглянути невирішені питання</Button>}
          {needsConfirmation && <Button onClick={() => go("confirm")} disabled={Boolean(pending)}>До підтвердження</Button>}
          {canEdit && <Button variant="outline" disabled={Boolean(pending)}
            onClick={() => act("auto-prepare", batch.revision)}>Повторно підготувати дані</Button>}
        </div>
      </>}
      <p className="text-sm text-copy-muted">{financialNote}</p>
      <ClientImportPreview key={params.get("filter") || ""} id={id} revision={batch.revision} filter={params.get("filter") || ""}
        onFilter={(value) => go("preview", value)} onOpen={(row) => { setNotice(null); setEditor({ ...row, openedRevision: batch.revision }); }} />
    </Card>}
    {step === "confirm" && stats && <Card className={importPanel}>
      <h3 className="section-title">Підсумок перед виконанням</h3>
      <Metrics entries={[...planMetrics(stats), ...typeMetrics(stats)]} />
      <p className="text-sm text-copy-muted">{financialNote}</p>
      {!canStart && <p className="text-sm text-copy-muted">Для запуску потрібні дозволи на виконання імпорту та створення нових клієнтів, якщо вони є у плані.</p>}
      {stats.exception_rows > 0 && <Button variant="outline" onClick={() => go("preview", "exceptions")}>Переглянути невирішені питання</Button>}
      <Button className={touch} disabled={Boolean(pending) || !needsConfirmation || !canStart || stats.exception_rows > 0 || statistics.isFetching}
        onClick={() => act("confirm", batch.revision)}>{pending ? "Підтверджуємо…" : "Підтвердити та імпортувати"}</Button>
    </Card>}
    {step === "progress" && <QueryState query={progressQuery}>{(current) => <Card className={importPanel}>
      <h3 className="section-title">Виконання імпорту</h3>
      <ClientProgress data={current} />
      <p className="text-sm text-copy-muted">Якщо закрити цю сторінку, наступні порції не надсилатимуться. Ви зможете відкрити партію та продовжити імпорт.</p>
      {canStart && active.has(current.status) && !current.requires_confirmation && (current.can_execute || current.active_until) &&
        <Button disabled={Boolean(pending)} onClick={() => act("execute", current.revision)}>{pending ? "Виконуємо…" : "Продовжити імпорт"}</Button>}
      {current.requires_confirmation && <Button variant="outline" disabled={Boolean(pending)}
        onClick={() => go(needsConfirmation ? "confirm" : "preview")}>Перевірити партію</Button>}
      {terminal.has(current.status) && <Button variant="outline" onClick={() => go("report")}>Переглянути звіт</Button>}
    </Card>}</QueryState>}
    {step === "report" && <Card className={importPanel}>
      <h3 className="section-title">Результати імпорту</h3>
      {progress && <ClientProgress data={progress} />}
      {status !== "completed" && <Button variant="outline" onClick={() => go(needsConfirmation ? "confirm" : "preview")}>Перевірити партію</Button>}
      <ClientImportReport id={id} />
    </Card>}
    {editor && batch && <ClientRowEditor id={id} row={editor} revision={batch.revision} total={batch.statistics.total_rows}
      editable={canEdit} pending={Boolean(pending)} conflict={conflict} notice={notice} onAcknowledge={() => setConflict(false)}
      onSave={act} onClose={() => { setEditor(null); setConflict(false); }} />}
    <ConfirmDialog open={remove} title="Видалити тимчасові дані імпорту?"
      description="Партію, попередній перегляд, звіт і чернетки змін буде видалено. Створені картки клієнтів та збережені відомості про їхнє походження залишаться в CRM."
      confirmLabel="Видалити тимчасові дані" danger isPending={Boolean(pending)}
      onClose={() => setRemove(false)} onConfirm={() => act("delete", batch.revision)} />
  </section>;
}

function ClientProgress({ data }) {
  return <>
    <progress className="w-full accent-ink" aria-label="Прогрес імпорту" value={data.processed ?? (data.total_rows - data.remaining)} max={Math.max(1, data.total_rows)} />
    <Metrics entries={[
      ["Усього рядків", data.total_rows], ["Оброблено", data.processed ?? (data.total_rows - data.remaining)], ["Створено клієнтів", data.created],
      ["Пов’язано з карткою", data.already_imported], ["Пропущено", data.skipped], ["Помилки", data.errors], ["Залишилося", data.remaining],
    ]} />
  </>;
}
