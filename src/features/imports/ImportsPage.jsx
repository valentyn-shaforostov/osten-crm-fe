import { activityImportsPath, canAccessActivityImports } from "./activityModel";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileSpreadsheet } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { TablePagination } from "@/components/ui/table-pagination";
import { Field, Notice } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BrandLoader } from "@/components/common/BrandLoader";
import { findPreviewRow, listImports, readImport, writeImport } from "./api";
import { UploadForm } from "./UploadForm";
import { ImportNavigation } from "./ImportNavigation";
import { runImport } from "./execution";
import { Mappings, RowEditor, Rules } from "./Preparation";
import { Preview, Report, Statistics } from "./Rows";
import { TagExceptions } from "./ReviewPanels";
import { ImportResponsiveTable, Metrics, QueryState } from "./shared";
import { useImportRead, useProjectImportRows } from "./queries";
import {
  batchStates, canAccessWorkImports, workImportsPath, canAccessClientImports, clientImportsPath, projectImportsHome, executePermission, importError, importPanel, importsPath, financialNote, linkClass, pageSize, preparePermission, projectImportSummary, terminal, touch, uuidPattern,
} from "./model";

export function ImportsPage() {
  const { hasPermission } = useAuth();
  const canPrepare = hasPermission(preparePermission);
  const canExecute = hasPermission(executePermission);
  const canCreateProjects = hasPermission("projects.create");
  const { batchId } = useParams();
  const [params] = useSearchParams();
  if (!batchId && params.get("kind") !== "projects" && canAccessClientImports(hasPermission)) return <Navigate to={clientImportsPath} replace />;
  if (!batchId && !canPrepare && !canExecute && canAccessWorkImports(hasPermission)) return <Navigate to={workImportsPath} replace />;
  if (!batchId && !canPrepare && !canExecute && canAccessActivityImports(hasPermission)) return <Navigate to={activityImportsPath} replace />;
  if (!canPrepare && !canExecute) return <Navigate to="/forbidden" replace />;
  if (batchId && !uuidPattern.test(batchId)) return <Navigate to={importsPath} replace />;
  return batchId
    ? <BatchWizard key={batchId} id={batchId} canPrepare={canPrepare} canExecute={canExecute} canCreateProjects={canCreateProjects} canViewProject={hasPermission("projects.view")} />
    : <ImportHome canPrepare={canPrepare} />;
}

function ImportHome({ canPrepare }) {
  const [upload, setUpload] = useState(false);
  const [id, setId] = useState("");
  const [page, setPage] = useState(1);
  const history = useQuery({
    queryKey: ["imports", "project-history", page], retry: false, enabled: canPrepare,
    queryFn: ({ signal }) => listImports("projects", page, pageSize, signal),
  });
  const navigate = useNavigate();
  return <section className="min-w-0 space-y-5">
    <ImportNavigation kind="projects" />
    <Card className={`${importPanel} flex flex-wrap items-center justify-between gap-3`}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lime-soft text-ink"><FileSpreadsheet size={22} /></span>
        <div><h3 className="font-semibold">Проєкти</h3><p className="text-sm text-copy-muted">Історичні проєкти з Excel</p></div>
      </div>
      {canPrepare && !upload && <Button className={touch} onClick={() => setUpload(true)}>Імпортувати проєкти</Button>}
    </Card>
    {upload && canPrepare && <UploadForm onClose={() => setUpload(false)} />}
    <Card className={importPanel}>
      <h3 className="section-title">Партії імпорту</h3>
      {canPrepare && <QueryState query={history}>{(data) => <>
        <ImportResponsiveTable label="Партії імпорту проєктів" headers={["Файл", "Джерело", "Рядків", "Стан", "Дії"]}
          rows={data.items.map((batch) => ({ id: batch.id, cells: [
            batch.filename, batch.source, batch.statistics.total_rows, batchStates[batch.status],
            <Link className={linkClass} to={`${importsPath}/${batch.id}`}>Відкрити партію</Link>,
          ] }))} />
        <TablePagination page={data.page} pageSize={data.page_size} total={data.total} onPage={setPage} />
      </>}</QueryState>}
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => {
        e.preventDefault();
        if (uuidPattern.test(id.trim())) navigate(`${importsPath}/${id.trim()}`);
      }}>
        <Field label="ID партії" className="min-w-0 grow sm:max-w-96">
          <Input className={touch} required value={id} maxLength={36} autoComplete="off" spellCheck={false}
            placeholder="UUID партії" onChange={(e) => setId(e.target.value)} />
        </Field>
        <Button type="submit" disabled={!uuidPattern.test(id.trim())} className={touch}>Продовжити</Button>
      </form>
    </Card>
  </section>;
}

const stepLabels = {
  preview: "Перевірка результатів", confirm: "Підтвердження", progress: "Виконання", report: "Результати",
};

function BatchWizard({ id, canPrepare, canExecute, canCreateProjects, canViewProject }) {
  const [params, setParams] = useSearchParams();
  const client = useQueryClient();
  const batchQuery = useImportRead(id, "", undefined, canPrepare);
  const progressQuery = useImportRead(id, "progress", undefined, canExecute);
  const batch = canPrepare ? batchQuery.data : undefined;
  const progress = canExecute ? progressQuery.data : undefined;
  const status = progress && (!batch || progress.revision >= batch.revision) ? progress.status : batch?.status;
  const [drafts, setDrafts] = useState({});
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState(null);
  const [conflicts, setConflicts] = useState({});
  const [editor, setEditor] = useState(null);
  const [dialog, setDialog] = useState("");
  const working = useRef(null);
  const progressKey = ["imports", id, "progress", undefined];

  useEffect(() => () => working.current?.abort(), [id, canPrepare, canExecute]);

  const allowed = [
    ...(canPrepare ? ["preview", "confirm"] : []),
    ...(canExecute ? ["progress", "report"] : []),
  ];
  const requested = params.get("step");
  const reviewTabs = ["tags", "mappings", "rules"];
  const stepRequest = reviewTabs.includes(requested) ? "preview" : requested;
  const review = reviewTabs.includes(requested) ? requested : "";
  const defaultStep = terminal.has(status) && canExecute ? "report"
    : ["confirmed", "importing"].includes(status) && canExecute ? "progress"
      : canPrepare ? "preview" : "progress";
  const step = allowed.includes(stepRequest) ? stepRequest : defaultStep;
  const mayStart = canExecute && canCreateProjects;
  const editable = canPrepare && status !== "importing" && !terminal.has(status) && !pending;
  const statistics = useImportRead(id, "statistics", undefined, canPrepare && ["preview", "confirm"].includes(step));
  const inventory = useProjectImportRows(id, batch?.revision, Boolean(batch?.kind === "projects" && canPrepare && ["preview", "confirm"].includes(step)));
  const projectSummary = projectImportSummary(inventory.data);
  const existing = useImportRead(id, "preview", { page: 1, page_size: 1, status: "already_imported" }, canPrepare && ["preview", "confirm"].includes(step) && !progress);
  const imported = useImportRead(id, "preview", { page: 1, page_size: 1, status: "imported" }, canPrepare && ["preview", "confirm"].includes(step) && !progress);
  const importedCount = progress ? progress.created + progress.already_imported
    : existing.data && imported.data ? existing.data.total + imported.data.total : undefined;

  function go(next) {
    setParams({ step: next });
  }

  function clear(key) {
    setDrafts((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setConflict(key, null);
  }

  function setConflict(key, value) {
    setConflicts((current) => ({ ...current, [key]: value }));
  }

  function edit(key, field, value, revision) {
    setDrafts((current) => ({
      ...current,
      [key]: { revision: current[key]?.revision ?? revision, values: { ...current[key]?.values, [field]: value } },
    }));
  }

  function rememberProgress(value) {
    client.setQueryData(progressKey, value);
  }

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["imports", id] }),
      client.invalidateQueries({ queryKey: ["imports", "project-history"] }),
    ]);
  }

  async function save(action, revision, values, row, onSaved, key = row ? `row-${row}` : action) {
    if (!editable || working.current) return;
    if (conflicts[key]) return;
    const controller = new AbortController();
    working.current = controller;
    setPending(true);
    setNotice(null);
    try {
      let data;
      if (action === "omit-tags") {
        let nextRevision = revision;
        for (const selected of values.rows) {
          if (controller.signal.aborted) return;
          ({ data } = await writeImport(id, "override", nextRevision, {
            override: { ...selected.override, tag_ids: [] },
          }, selected.excel_row));
          nextRevision = data.revision;
        }
      } else {
        ({ data } = await writeImport(id, action, revision, values, row));
      }
      if (controller.signal.aborted) return;
      client.setQueryData(["imports", id, "", undefined], data);
      await refresh();
      if (controller.signal.aborted) return;
      clear(key);
      onSaved?.();
      if (action === "confirm") {
        setDialog("");
        if (data.status === "confirmed" && data.confirmed_at) {
          setNotice({ text: "Партію підтверджено." });
          if (dialog?.execute) {
            go("progress");
            await executeRevision(data.revision, controller);
          } else if (canExecute) go("progress");
        } else {
          setParams(data.status === "ready" ? { step: "preview" } : { step: "preview", status: data.status === "failed" ? "invalid" : "needs_mapping" });
          setNotice({ kind: "error", text: data.status === "ready"
            ? "Підготовлені дані змінилися. Перевірте оновлений результат і підтвердьте партію знову."
            : "Партія потребує виправлень. Перевірте позначені рядки." });
        }
      } else if (action === "auto-prepare") {
        setConflicts({});
        setEditor(null);
        setParams(data.status === "needs_mapping" ? { step: "tags" } : { step: "preview" });
        setNotice({ text: "Автоматичне зіставлення оновлено." });
      } else setNotice({ text: "Зміни збережено." });
    } catch (error) {
      if (controller.signal.aborted) return;
      setDialog("");
      if (error.status === 409) {
        const stale = error.data?.detail === "The import batch changed. Reload it before submitting edits.";
        setConflict(key, { stale });
        await refresh();
        if (row && !controller.signal.aborted) {
          try {
            const fresh = await findPreviewRow(id, row, batch.statistics.total_rows, controller.signal);
            if (!controller.signal.aborted && fresh) setEditor({ ...fresh, observedRevision: revision });
            if (!controller.signal.aborted && !fresh) setConflict(key, { stale, reloadFailed: true });
          } catch {
            if (!controller.signal.aborted) setConflict(key, { stale, reloadFailed: true });
          }
        }
      } else {
        if (action === "omit-tags") await refresh();
        setNotice({ kind: "error", text: importError(error) });
      }
    } finally {
      if (working.current === controller) {
        working.current = null;
        setPending(false);
      }
    }
  }

  async function executeRevision(revision, controller) {
    const latest = await readImport(id, "progress", undefined, controller.signal);
    if (controller.signal.aborted) return;
    rememberProgress(latest);
    const result = latest.revision !== revision ? { paused: true, conflict: true }
      : await runImport(id, latest, { signal: controller.signal, onProgress: rememberProgress });
    if (controller.signal.aborted) return;
    const current = client.getQueryData(progressKey);
    await refresh();
    if (controller.signal.aborted) return;
    if (terminal.has(current?.status)) {
      await Promise.all(["projects", "clients", "dashboard", "reports"].map((root) =>
        client.invalidateQueries({ queryKey: [root] })));
      if (!controller.signal.aborted) go("report");
    }
    else if (current?.status === "needs_mapping" && canPrepare) setParams({ step: "preview", status: "needs_mapping" });
    if (result.paused) setNotice({ kind: "error", text: result.conflict
      ? "Стан партії змінився. Перевірте актуальний прогрес перед продовженням."
      : "Виконання призупинено. Перевірте прогрес і натисніть «Продовжити»." });
  }

  async function start(revision) {
    if (!mayStart || working.current) return;
    const controller = new AbortController();
    working.current = controller;
    setPending(true);
    setDialog("");
    setNotice(null);
    try {
      await executeRevision(revision, controller);
    } catch (error) {
      if (!controller.signal.aborted) setNotice({ kind: "error", text: importError(error) });
    } finally {
      if (working.current === controller) {
        working.current = null;
        setPending(false);
      }
    }
  }

  function feedback(key) {
    const conflict = conflicts[key];
    if (!conflict) return null;
    return <div className="space-y-2">
      <Notice kind="error">{conflict.stale
        ? "Дані партії змінено в іншій вкладці. Чернетку збережено. Звірте її з актуальними даними."
        : "Стан партії змінився. Перевірте поточний стан перед повторною дією."}</Notice>
      {conflict.reloadFailed || batchQuery.isError ? <Button variant="outline" disabled={pending} onClick={async () => {
        await refresh();
        if (editor) {
          try {
            const fresh = await findPreviewRow(id, editor.excel_row, batch.statistics.total_rows);
            if (fresh) { setEditor({ ...fresh, observedRevision: batch.revision }); setConflict(key, { ...conflict, reloadFailed: false }); }
          } catch { setConflict(key, { ...conflict, reloadFailed: true }); }
        }
      }}>Оновити дані</Button> : <Button variant="outline" disabled={pending} onClick={() => {
        if (drafts[key]) setDrafts((current) => ({ ...current, [key]: { ...current[key], revision: batch.revision } }));
        setConflict(key, null);
      }}>Перевірено, підготувати зміни повторно</Button>}
    </div>;
  }

  const resumeAvailable = progress && ["confirmed", "importing"].includes(progress.status)
    && !progress.requires_confirmation && (progress.can_execute || progress.active_until);
  const unsaved = Object.keys(drafts).length;
  const blockActions = pending || !editable;
  const exceptions = () => setParams(projectSummary?.unresolvedTags ? { step: "tags" }
    : { step: "preview", status: batch?.statistics.needs_mapping_rows ? "needs_mapping" : "invalid" });
  const editRow = (row) => setEditor({ ...row, observedRevision: batch.revision });
  const canConfirm = status === "ready" && !unsaved && editable && !conflicts.confirm;
  const confirmationEntries = (summary, counts = projectSummary) => [
    ["Буде створено проєктів", summary.ready_rows],
    ["Завершені", counts && (counts.readyStatuses.completed || 0)],
    ["В роботі", counts && (counts.readyStatuses.in_progress || 0)],
    ["В очікуванні", counts && (counts.readyStatuses.suspended || 0)],
    ["Уже імпортовано проєктів", importedCount], ["Виключені", summary.skipped_rows],
    ["Блокувальні помилки", counts?.blockingCount], ["Рядки з невирішеними питаннями", summary.exception_rows],
  ];

  if (batch?.kind === "tasks_events") return <Navigate to={`${workImportsPath}/${id}`} replace />;
  if (batch?.kind === "clients") return <Navigate to={`${clientImportsPath}/${id}`} replace />;
  return <section className="min-w-0 space-y-4 [&_button]:whitespace-normal">
    <div className="flex flex-wrap justify-between gap-2">
      <Link to={projectImportsHome} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"><ArrowLeft size={16} /> Імпорт даних</Link>
      {unsaved > 0 && <span className="self-center text-xs text-copy-muted">Є незбережені зміни</span>}
    </div>
    <Card className={importPanel}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="section-title min-w-0 break-all">{batch?.filename || "Імпорт проєктів"}</h2>
        {status && <span className="rounded-full bg-lime-soft px-3 py-1 text-xs font-semibold">{batchStates[status]}</span>}
      </div>
      <p className="break-all text-xs text-copy-muted">ID партії · {id}</p>
      {batch && <p className="break-words text-sm text-copy-muted">
        {batch.source} · {new Date(batch.created_at).toLocaleString("uk-UA")} · {batch.statistics.total_rows} рядків · версія {batch.revision}
      </p>}
    </Card>
    <ol className="flex min-w-0 flex-wrap gap-1 rounded-xl border border-outline bg-surface p-1.5" aria-label="Етапи імпорту">
      {allowed.map((key) => <li key={key}><Button className={touch} variant={step === key ? "default" : "ghost"} aria-current={step === key ? "step" : undefined}
        disabled={pending} onClick={() => go(key)}>{stepLabels[key]}</Button></li>)}
    </ol>
    <UploadNotice />
    <Notice kind={notice?.kind}>{notice?.text}</Notice>
    {canPrepare && !batch && <QueryState query={batchQuery}>{() => null}</QueryState>}
    {step !== "progress" && progressQuery.isError && canExecute && <QueryState query={progressQuery}>{() => null}</QueryState>}
    {step === "preview" && batch && <>
      <QueryState query={statistics}>{(data) => <Statistics statistics={data} already={importedCount} projectSummary={projectSummary} />}</QueryState>
      {!progress && existing.isError && <QueryState query={existing}>{() => null}</QueryState>}
      {!progress && imported.isError && <QueryState query={imported}>{() => null}</QueryState>}
      <Card className={importPanel}>
        <h3 className="section-title">Автоматичне зіставлення</h3>
        <p className="text-sm text-copy-muted">Сервер повторно підбирає відповідники для рядків цієї партії та зберігає ручні рішення.</p>
        {feedback("auto-prepare")}
        <div className="flex flex-wrap gap-2">
          {editable && <Button variant="outline" disabled={Boolean(conflicts["auto-prepare"])} className={touch}
            onClick={() => save("auto-prepare", batch.revision)}>Повторно підготувати дані</Button>}
          {batch.statistics.exception_rows > 0 && <Button className={touch} onClick={exceptions}>Переглянути невирішені питання</Button>}
          {status === "ready" && <Button className={touch} onClick={() => go("confirm")}>До підтвердження</Button>}
        </div>
      </Card>
      <nav className="flex flex-wrap gap-2" aria-label="Перевірка партії">
        {[["", "Проєкти"], ["tags", "Невирішені теги"], ["mappings", "Групові зіставлення"]].map(([key, label]) =>
          <Button key={key} className={touch} variant={review === key ? "default" : "outline"} aria-pressed={review === key}
            disabled={pending} onClick={() => go(key || "preview")}>{label}</Button>)}
      </nav>
      {!review && <Preview key={batch.revision} id={id} params={params} setParams={setParams} editable={editable} enabled editRow={editRow}
        inventory={inventory} />}
      {review === "tags" && <TagExceptions id={id} revision={batch.revision} inventory={inventory}
        pending={blockActions || Boolean(conflicts["tag-exceptions"])} editRow={editable ? editRow : undefined} save={save}
        feedback={feedback("tag-exceptions")} />}
      <fieldset hidden={review !== "mappings"} disabled={blockActions} className="min-w-0 space-y-3">
        {feedback("mappings")}
        <Mappings id={id} batch={batch} draft={drafts.mappings} edit={edit} clear={clear} save={save} pending={pending || Boolean(conflicts.mappings)} enabled={review === "mappings"} />
      </fieldset>
    </>}
    {batch && ["preview", "confirm"].includes(step) && <Card className={importPanel}>
      <details open={review === "rules" || undefined}>
        <summary className="cursor-pointer font-semibold">Параметри імпорту</summary>
        <fieldset disabled={blockActions} className="min-w-0 space-y-3">
          {feedback("rules")}
          <Rules batch={batch} draft={drafts.rules} edit={edit} clear={clear} save={save} pending={pending || Boolean(conflicts.rules)} />
        </fieldset>
      </details>
      <p className="text-sm text-copy-muted">{financialNote}</p>
    </Card>}
    {step === "confirm" && batch && <Card className={importPanel}>
      <h3 className="section-title">Підтвердження імпорту</h3>
      {feedback("confirm")}
      <QueryState query={statistics}>{(summary) => <Metrics entries={confirmationEntries(summary)} />}</QueryState>
      {status !== "ready" && !["confirmed", "completed", "importing"].includes(status) &&
        <p className="text-sm text-copy-muted">Підтвердження доступне після підготовки всіх включених рядків.</p>}
      {batch.statistics.exception_rows > 0 && <Button variant="outline" className={touch} onClick={exceptions}>Переглянути невирішені питання</Button>}
      {status === "ready" && <Button className={touch} disabled={!canConfirm || !statistics.data}
        onClick={() => setDialog({ type: "confirm", revision: batch.revision, execute: mayStart, summary: statistics.data, counts: projectSummary })}>
        {mayStart ? "Підтвердити та імпортувати" : "Підтвердити партію"}
      </Button>}
      {unsaved > 0 && <p className="text-sm text-copy-muted">Збережіть або скиньте чернетки перед підтвердженням.</p>}
    </Card>}
    {step === "progress" && <Card className={importPanel}>
      <h3 className="section-title">Виконання імпорту</h3>
      <QueryState query={progressQuery}>{(data) => <>
        <progress className="h-3 w-full accent-lime-dark" aria-label="Прогрес імпорту" max={Math.max(1, data.total_rows)}
          value={data.processed ?? (data.total_rows - data.remaining)} />
        <Metrics entries={[["Створено", data.created], ["Вже існували", data.already_imported], ["Виключено", data.skipped],
          ["Помилки й конфлікти", data.errors], ["Залишилося", data.remaining], ["Усього рядків", data.total_rows]]} />
        {data.active_until && <p className="text-sm text-copy-muted">Сервер обробляє порцію. Резервування діє до {new Date(data.active_until).toLocaleTimeString("uk-UA")}.</p>}
        {pending && <BrandLoader label="Виконуємо імпорт порціями…" />}
        {data.requires_confirmation && !terminal.has(data.status) && <p className="text-sm text-copy-muted">Потрібно підготувати та підтвердити партію.</p>}
        <div className="flex flex-wrap gap-2">
          {resumeAvailable && mayStart && <Button className={touch} disabled={pending || Boolean(unsaved)} onClick={() => setDialog({ type: "execute", revision: progress.revision })}>
            {data.status === "confirmed" && !data.active_until ? "Розпочати імпорт" : "Продовжити"}
          </Button>}
          {data.status === "needs_mapping" && canPrepare && <Button variant="outline" disabled={pending} onClick={exceptions}>До невирішених питань</Button>}
          {resumeAvailable && !mayStart && <p className="text-sm text-copy-muted">Для запуску потрібен дозвіл на створення проєктів.</p>}
          {terminal.has(data.status) && <Button variant="outline" disabled={pending} onClick={() => go("report")}>Відкрити звіт</Button>}
          <Button variant="outline" disabled={pending} onClick={refresh}>Оновити прогрес</Button>
        </div>
      </>}</QueryState>
    </Card>}
    {canExecute && <div hidden={step !== "report"}><Report id={id} canViewProject={canViewProject} canPrepare={canPrepare} enabled={step === "report"} /></div>}
    {editor && batch && <RowEditor key={editor.excel_row} id={id} row={editor} revision={editor.observedRevision} draft={drafts[`row-${editor.excel_row}`]}
      edit={edit} save={save} pending={pending} blocked={Boolean(conflicts[`row-${editor.excel_row}`]) || !editable} feedback={<>{feedback(`row-${editor.excel_row}`)}<Notice kind={notice?.kind}>{notice?.text}</Notice></>}
      onClose={() => setEditor(null)} onDiscard={() => { clear(`row-${editor.excel_row}`); setEditor(null); }} />}
    {dialog?.type === "confirm" && <Modal open title="Підтвердження імпорту" onClose={() => setDialog("")} dismissible={!pending}>
      <div className="space-y-4">
        <Metrics entries={confirmationEntries(dialog.summary, dialog.counts)} />
        <p className="text-sm text-copy-muted">Сервер повторно перевірить підготовлені дані перед виконанням.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={pending} onClick={() => setDialog("")}>Повернутися до перевірки</Button>
          <Button disabled={pending} onClick={() => save("confirm", dialog.revision)}>
            {dialog.execute ? "Підтвердити та імпортувати" : "Підтвердити"}
          </Button>
        </div>
      </div>
    </Modal>}
    <ConfirmDialog open={dialog?.type === "execute"} title="Виконати імпорт?"
      description="CRM створюватиме записи порціями. Поточна порція може завершитися після закриття сторінки."
      confirmLabel="Виконати" isPending={pending}
      onClose={() => setDialog("")} onConfirm={() => start(dialog.revision)} />
  </section>;
}

function UploadNotice() {
  const location = useLocation();
  const upload = location.state?.upload;
  return <Notice>{upload === "repeat" ? "Цю книгу вже завантажено. Відкрито наявну партію." : upload === "created" ? "Книгу завантажено. Сервер виконав автоматичне зіставлення." : null}</Notice>;
}
