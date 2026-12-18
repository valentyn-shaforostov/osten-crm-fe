import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Field, Notice, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { CLIENT_TYPES, clientTaxCodeLabel, clientTaxCodeLength } from "@/features/clients/constants/clientTypes";
import { clientTagsError, httpWebsite, parseClientTags } from "@/features/clients/utils/clientValidation";
import { findPreviewRow, readImportPages } from "./api";
import { clientActions, clientRowIssues, clientRowStates, rowResponsible } from "./clientModel";
import { DirectoryPicker } from "./DirectoryPicker";
import { finalRow, linkClass, touch } from "./model";
import { Issues, QueryState } from "./shared";

const textFields = [
  ["name", "ПІБ / Найменування", "text"], ["tax_code", "", "text"], ["birth_date", "Дата народження", "date"],
  ["email", "Email", "email"], ["phone", "Телефон", "tel"], ["website", "Веб-сайт", "url"],
  ["contact_access", "Доступ до контакту", "text"],
];

export function ClientRowEditor({ id, row, revision, total, editable, pending, conflict, notice, onAcknowledge, onSave, onClose }) {
  const [reviewedRevision, setReviewedRevision] = useState(revision);
  const [changes, setChanges] = useState({});
  const [fieldErrors, setFieldErrors] = useState(null);
  const [employeeLabel, setEmployeeLabel] = useState("");
  const [match, setMatch] = useState(null);
  const [comparison, setComparison] = useState("");
  const [duplicateChoice, setDuplicateChoice] = useState("");
  const stale = reviewedRevision !== revision || conflict;
  const fresh = useQuery({
    queryKey: ["imports", id, "focused-row", row.excel_row, revision], enabled: stale || reviewedRevision !== row.openedRevision,
    queryFn: async ({ signal }) => {
      const latest = await findPreviewRow(id, row.excel_row, total, signal);
      if (!latest) throw Object.assign(new Error("Import row unavailable"), { status: 404 });
      return latest;
    }, retry: false,
  });
  const current = fresh.data || row;
  const profile = current.draft.profile;
  const issues = clientRowIssues(current);
  const duplicateRows = current.draft.duplicate_rows ?? [];
  const compareRow = duplicateRows.includes(Number(comparison)) ? Number(comparison) : duplicateRows[0];
  const other = useQuery({
    queryKey: ["imports", id, "focused-row", compareRow, revision], enabled: Boolean(compareRow),
    queryFn: async ({ signal }) => {
      const related = await findPreviewRow(id, compareRow, total, signal);
      if (!related) throw Object.assign(new Error("Import row unavailable"), { status: 404 });
      return related;
    }, retry: false,
  });
  const groups = useQuery({
    queryKey: ["imports", id, "client-candidate-groups", revision], enabled: editable && !finalRow(current) && Boolean(current.draft.candidates?.length),
    queryFn: ({ signal }) => readImportPages(id, "candidates", { field: "client" }, signal), retry: false,
  });
  const group = groups.data?.find(({ excel_row }) => excel_row === current.excel_row);
  const candidates = group?.candidates ?? [];
  const clientType = changes.client_type ?? profile.client_type;
  const canEdit = editable && !finalRow(current);
  const blocked = pending || stale || !canEdit;
  const unsaved = Object.keys(changes).length > 0;
  const blockDecision = blocked || unsaved;
  const preparedEmployee = Object.hasOwn(changes, "responsible_user_id") ? changes.responsible_user_id : profile.responsible_user_id;

  function set(field, value) {
    setFieldErrors(null);
    setChanges((previous) => ({ ...previous, [field]: value }));
  }

  async function save(decisions) {
    if (blocked) return;
    if (await onSave("clients", reviewedRevision, { decisions })) onClose();
  }

  function saveProfile(event) {
    event.preventDefault();
    if (!unsaved) return;
    const decision = Object.fromEntries(Object.entries(changes).map(([key, value]) =>
      [key, typeof value === "string" ? value.trim() || null : value]));
    const errors = {};
    if (decision.tags != null) {
      const error = clientTagsError(decision.tags);
      if (error) errors.tags = error;
      decision.tags = parseClientTags(decision.tags);
    }
    if (clientType === "legal_entity" && (profile.birth_date || Object.hasOwn(decision, "birth_date"))) decision.birth_date = null;
    if (Object.hasOwn(decision, "name") && !decision.name) errors.name = "Вкажіть ПІБ або найменування";
    if (decision.website && !httpWebsite(decision.website)) errors.website = "Вкажіть адресу сайту з http:// або https://";
    if (decision.tax_code && (!/^[0-9]+$/.test(decision.tax_code) || decision.tax_code.length !== clientTaxCodeLength(clientType))) {
      errors.tax_code = `Вкажіть ${clientTaxCodeLength(clientType)} цифр`;
    }
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }
    void save({ [current.excel_row]: decision });
  }

  function saveDuplicate() {
    const rows = [current, other.data].sort((first, second) => first.excel_row - second.excel_row);
    const [first, second] = rows;
    const firstAction = first.draft.client_id ? { action: "link", client_id: first.draft.client_id } : { action: "create" };
    const decisions = {
      merge: { [first.excel_row]: firstAction, [second.excel_row]: { action: "merge", merge_row: first.excel_row } },
      separate: { [first.excel_row]: { action: "create" }, [second.excel_row]: { action: "create" } },
      exclude: { [current.excel_row]: { action: "skip" } },
    };
    void save(decisions[duplicateChoice]);
  }

  return <Modal open title={`Рядок Excel ${current.excel_row} · ${profile.name}`} onClose={onClose} dismissible={!pending} className="max-w-4xl">
    <div className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
      {!stale && <Notice kind={notice?.kind}>{notice?.text}</Notice>}
      {stale && <div className="space-y-2">
        <Notice kind="error">Дані партії змінилися. Чернетку збережено. Звірте її з актуальними значеннями.</Notice>
        <QueryState query={fresh}>{() => <Button variant="outline" disabled={pending || fresh.isFetching}
          onClick={() => { setReviewedRevision(revision); onAcknowledge(); }}>Перевірено, дозволити повторне збереження</Button>}</QueryState>
      </div>}
      <p className="text-sm font-semibold">{clientRowStates[current.status]} · {clientActions[current.draft.action]}</p>
      {issues.length > 0 && <div className="space-y-2 rounded-xl border border-outline p-3 text-sm">
        <h3 className="font-semibold">Помилки та попередження</h3><Issues items={issues} />
        {issues.some(({ code, column }) => code === "client_invalid_field" && (column === "tax_code" || column === "ІНН")) &&
          <p>Вихідний податковий номер: <strong>{String(current.source_values["ІНН"] ?? "—")}</strong>. Очікується {clientTaxCodeLength(clientType)} цифр.</p>}
        {issues.some(({ code }) => code === "client_invalid_advance") &&
          <p>Виправте передплату у файлі й завантажте нову версію або виключіть цей рядок.</p>}
      </div>}
      <ProfileSummary row={current} />
      <details className="space-y-2">
        <summary className="cursor-pointer font-semibold">Вихідні значення Excel</summary>
        <dl className="grid gap-2 sm:grid-cols-2">
          {Object.entries(current.source_values).filter(([key]) => key).map(([key, value]) => <Detail key={key} label={key} value={String(value ?? "—")} />)}
        </dl>
      </details>
      {Boolean(compareRow) && <section className="space-y-3 rounded-xl border border-outline p-3">
        <h3 className="font-semibold">Порівняння потенційних дублікатів</h3>
        {duplicateRows.length > 1 && <Field label="Рядок для порівняння"><Select value={compareRow} onChange={(event) => { setComparison(event.target.value); setDuplicateChoice(""); }}>
          {duplicateRows.map((number) => <option key={number} value={number}>Рядок {number}</option>)}
        </Select></Field>}
        <QueryState query={other}>{(related) => <>
          <div className="grid gap-3 md:grid-cols-2">
            {[current, related].map((item) => <div key={item.excel_row} className="min-w-0 rounded-xl bg-canvas-soft p-3">
              <h4 className="mb-2 font-semibold">Рядок {item.excel_row}</h4><ProfileSummary row={item} compareWith={item === current ? related : current} />
            </div>)}
          </div>
          {canEdit && !finalRow(related) && <>
            <Field label="Рішення щодо дублікатів"><Select className={touch} value={duplicateChoice} disabled={blocked}
              onChange={(event) => setDuplicateChoice(event.target.value)}>
              <option value="">Оберіть рішення</option>
              <option value="merge">Використати одну картку клієнта</option>
              <option value="separate">Створити окремі картки</option>
              <option value="exclude">Виключити відкритий рядок</option>
            </Select></Field>
            {duplicateChoice === "merge" && <p className="text-sm">Обидва рядки Excel будуть пов’язані з однією карткою CRM. Для створення картки використовуються дані ранішого рядка.</p>}
            {duplicateChoice === "separate" && <p className="text-sm">Для кожного з двох рядків буде заплановано окрему картку, навіть якщо дані збігаються.</p>}
            <Button disabled={!duplicateChoice || blockDecision} onClick={saveDuplicate}>Застосувати рішення</Button>
          </>}
        </>}</QueryState>
      </section>}
      {canEdit && <form className="space-y-4" onSubmit={saveProfile}>
        <h3 className="section-title">Підготовлені дані</h3>
        <fieldset disabled={blocked} className="grid min-w-0 gap-3 sm:grid-cols-2">
          <Field label="Тип клієнта"><Select className={touch} value={clientType ?? ""}
            onChange={(event) => set("client_type", event.target.value)}>
            <option value="" disabled>Оберіть тип</option>
            {Object.entries(CLIENT_TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select></Field>
          {textFields.filter(([key]) => key !== "birth_date" || clientType !== "legal_entity").map(([key, label, type]) => {
            const value = changes[key] ?? profile[key] ?? "";
            return <Field key={key} label={key === "tax_code" ? clientTaxCodeLabel(clientType) : label} error={fieldErrors?.[key]}>
              <Input className={touch} type={type} value={value} inputMode={key === "tax_code" ? "numeric" : undefined}
                maxLength={{ name: 255, phone: 50, email: 255, contact_access: 100 }[key]}
                onChange={(event) => set(key, event.target.value)} />
            </Field>;
          })}
          <Field label="Теги клієнта" error={fieldErrors?.tags}>
            <textarea className="w-full rounded-xl border border-outline bg-surface p-3 font-normal" rows={3}
              value={changes.tags ?? (profile.tags ?? []).join("\n")} onChange={(event) => set("tags", event.target.value)} />
            <span className="block text-xs font-normal text-copy-muted">Один тег на рядок</span>
          </Field>
          <div className="min-w-0 space-y-2">
            <p className="font-semibold">Відповідальний</p>
            <p className="text-sm">{preparedEmployee ? employeeLabel || rowResponsible(current) : "Не призначено"}</p>
            <DirectoryPicker field="manager" label="Відповідальний" onPick={(employeeId, name) => { setEmployeeLabel(name); set("responsible_user_id", employeeId); }} />
            <Button variant="outline" onClick={() => set("responsible_user_id", "")}>Залишити без відповідального</Button>
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={blocked} onClick={() => set("tax_code", "")}>Імпортувати без податкового номера</Button>
          {clientType !== "legal_entity" && <Button variant="outline" disabled={blocked} onClick={() => set("birth_date", "")}>Очистити дату народження</Button>}
          <Button type="submit" disabled={blocked || !unsaved}>Зберегти виправлення</Button>
        </div>
      </form>}
      {unsaved && <p className="text-sm text-copy-muted">Збережіть виправлення перед вибором дії для рядка.</p>}
      {canEdit && <fieldset disabled={blockDecision} className="min-w-0 space-y-3 rounded-xl border border-outline p-3">
        <h3 className="font-semibold">Зіставлення з наявним клієнтом</h3>
        <p className="text-sm text-copy-muted">Вихідний рядок буде пов’язано з карткою CRM. Поля картки залишаться без змін.</p>
        {candidates.length > 0 && <Field label="Кандидати CRM"><Select className={touch} value={match?.id || ""}
          onChange={(event) => setMatch(candidates.find(({ id }) => id === event.target.value) ?? null)}>
          <option value="">Виберіть картку</option>
          {candidates.map(({ id, name, code, available }) => <option key={id} value={id} disabled={!available}>{name}{code && ` · ${code}`}{!available && " · недоступний"}</option>)}
        </Select></Field>}
        <DirectoryPicker field="client" onPick={(targetId, name) => setMatch({ id: targetId, name })} />
        {match && <p className="text-sm">Вибрано: {match.name}</p>}
        <Button disabled={!match || blockDecision} onClick={async () => {
          if (group?.candidates.some(({ id }) => id === match.id)) {
            if (await onSave("mappings", reviewedRevision, { changes: [{ group_id: group.group_id, target_id: match.id }] })) onClose();
          } else await save({ [current.excel_row]: { action: "link", client_id: match.id } });
        }}>Зіставити з наявним клієнтом</Button>
      </fieldset>}
      {canEdit && <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={blockDecision} onClick={() => save({ [current.excel_row]: { action: "create" } })}>Створити окрему картку</Button>
        <Button variant="outline" disabled={blockDecision} onClick={async () => {
          if (await onSave("override", reviewedRevision, { override: { excluded: true } }, current.excel_row)) onClose();
        }}>Виключити рядок</Button>
        {current.override?.action && current.override.action !== "auto" &&
          <Button variant="outline" disabled={blockDecision} onClick={() => save({ [current.excel_row]: { action: "auto" } })}>Повернути автоматичне рішення</Button>}
      </div>}
    </div>
  </Modal>;
}

function ProfileSummary({ row, compareWith }) {
  const { profile, advance, client_id: clientId } = row.draft;
  const different = (key, value) => !compareWith || value !== compareWith.draft.profile[key];
  return <dl className={compareWith ? "grid grid-cols-2 gap-2 text-sm" : "grid gap-2 text-sm sm:grid-cols-2"}>
    <Detail label="ПІБ / Найменування" value={profile.name} />
    <Detail label="Тип клієнта" value={CLIENT_TYPES[profile.client_type]} />
    <Detail label="Вихідний тип" value={String(row.source_values["Тип"] ?? "—")} />
    <Detail label="РНОКПП / ЄДРПОУ" value={profile.tax_code} />
    <Detail label="Email" value={profile.email} />
    <Detail label="Телефон" value={profile.phone} />
    <Detail label="Дата народження" value={profile.birth_date} />
    <Detail label="Відповідальний" value={rowResponsible(row)} />
    {different("website", profile.website) && <Detail label="Веб-сайт" value={profile.website} />}
    {(!compareWith || profile.tags?.join(", ") !== compareWith.draft.profile.tags?.join(", ")) && <Detail label="Теги клієнта" value={profile.tags?.join(", ")} />}
    {different("contact_access", profile.contact_access) && <Detail label="Доступ до контакту" value={profile.contact_access} />}
    {(!compareWith || advance !== compareWith.draft.advance) && <Detail label="Історична передплата" value={advance} />}
    {(row.execution_client_id || clientId) && <Detail label="Картка CRM" value={<Link className={linkClass} to={`/clients/${row.execution_client_id || clientId}`}>Відкрити картку клієнта</Link>} />}
  </dl>;
}

function Detail({ label, value }) {
  return <div className="min-w-0"><dt className="text-xs text-copy-muted">{label}</dt><dd>{value || "—"}</dd></div>;
}
