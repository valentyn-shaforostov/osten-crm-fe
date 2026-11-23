import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/api-data";
import { FinanceEntityName } from "./FinanceEntityName";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Select, Notice } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { decimalToMinor } from "@/features/invoices/utils/money";
import { todayKey } from "@/features/calendar/utils/calendarDates";
import { validDate } from "@/features/reports/utils/reportFilters";
import { useFinanceMutation, useFinanceQuery } from "../hooks/useFinances";
import {
  createOperationSession,
  normalizeAmount,
  money,
  operationError,
  reconciliationRequired,
} from "../utils/finance";
import {
  FinanceDialog,
  FinanceLookup,
  FinanceState,
  CurrencyFilter,
  ReconciliationWarning,
} from "./FinanceShared";
export function OperationFormDialog({
  kind,
  operation,
  invoice: initialInvoice,
  projectId,
  onClose,
  onSuccess,
}) {
  const payment = kind === "payments",
    editing = Boolean(operation?.id);
  const { hasPermission: has } = useAuth();
  const [invoice, setInvoice] = useState(
    initialInvoice ||
      (operation?.invoice_id
        ? { id: operation.invoice_id, project_id: operation.project_id }
        : null),
  );
  const [values, setValues] = useState({
    amount: operation?.amount || "",
    currency: operation?.currency || initialInvoice?.currency || "UAH",
    payment_date: operation?.payment_date || todayKey(),
    expense_date: operation?.expense_date || todayKey(),
    reference: operation?.reference || "",
    description: operation?.description || "",
    invoice_id:
      operation?.invoice_id ||
      initialInvoice?.id ||
      initialInvoice?.invoice_id ||
      "",
    project_id: projectId || operation?.project_id || "",
    category_id: operation?.category_id || "",
    scope: projectId
      ? "project"
      : operation?.scope ||
        (has("expenses.company.create") ? "company" : "project"),
  });
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const session = useRef(null);
  if (session.current == null) {
    session.current = createOperationSession();
  }
  const busy = useRef(false);
  const mutation = useFinanceMutation();
  const client = useQueryClient();
  const invoiceQuery = useFinanceQuery(
    "invoicePayments",
    { page: 1, page_size: 1 },
    Boolean(payment && values.invoice_id),
    values.invoice_id,
  );
  const selectedInvoice = invoiceQuery.isError
    ? null
    : invoiceQuery.data
      ? {
          ...invoice,
          ...invoiceQuery.data.invoice,
          invoice_number:
            invoiceQuery.data.invoice?.number || invoice?.invoice_number,
          ...invoiceQuery.data.summary,
        }
      : invoice;
  const balance = selectedInvoice || operation?.invoice_summary;
  const change = (key, value) => setValues((old) => ({ ...old, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    if (busy.current) return;
    try {
      if (!payment && !has("expense_categories.view"))
        return setError("Потрібне право перегляду категорій витрат");
      const amount = normalizeAmount(values.amount);
      const dateKey = payment ? "payment_date" : "expense_date";
      if (!validDate(values[dateKey])) return setError("Вкажіть коректну дату");
      if (
        payment &&
        !editing &&
        (!selectedInvoice || invoiceQuery.isError || invoiceQuery.isFetching)
      )
        return setError("Спочатку завантажте актуальний рахунок");
      if (payment && reconciliationRequired(balance))
        return setError("Створення платежу недоступне до звірки рахунку");
      if (
        payment &&
        editing &&
        balance?.outstanding_amount != null &&
        decimalToMinor(amount) - decimalToMinor(operation.amount) >
          decimalToMinor(balance.outstanding_amount)
      )
        return setError("Сума платежу перевищує залишок за рахунком");
      if (
        payment &&
        !editing &&
        (balance?.outstanding_amount == null ||
          decimalToMinor(amount) > decimalToMinor(balance.outstanding_amount))
      )
        return setError("Сума платежу перевищує залишок за рахунком або залишок не підтверджено");
      const payload = {
        amount,
        [dateKey]: values[dateKey],
        reference: values.reference.trim() || null,
        description: values.description.trim() || null,
      };
      if (editing) payload.version = operation.version;
      else if (payment)
        Object.assign(payload, {
          invoice_id: values.invoice_id,
          currency: selectedInvoice.currency,
        });
      else Object.assign(payload, { currency: values.currency });
      if (!payment) {
        if (!values.category_id) return setError("Оберіть категорію");
        const scope = values.scope;
        if (!has(`expenses.${scope}.${editing ? "update" : "create"}`))
          return setError("Недостатньо прав для вибраного типу витрати");
        if (scope === "project" && !values.project_id)
          return setError("Оберіть проєкт");
        Object.assign(payload, {
          project_id: scope === "project" ? values.project_id : null,
          category_id: values.category_id,
        });
      }
      busy.current = true;
      setError("");
      if (editing)
        await mutation.mutateAsync({
          kind,
          action: "update",
          id: operation.id,
          payload,
        });
      else
        await session.current.submit(payload, (body, key) =>
          mutation.mutateAsync({ kind, action: "create", payload: body, key }),
        );
      onSuccess(
        payment
          ? editing
            ? "Платіж оновлено"
            : "Платіж додано"
          : editing
            ? "Витрату оновлено"
            : "Витрату додано",
      );
      onClose();
    } catch (failure) {
      setUncertain(session.current.uncertain);
      setError(
        failure.status !== undefined
          ? operationError(failure)
          : failure.message,
      );
      if (failure.status === 409) {
        if (values.invoice_id) void invoiceQuery.refetch();
        void client.invalidateQueries({ queryKey: ["finances"] });
      }
    } finally {
      busy.current = false;
    }
  };
  const locked = mutation.isPending || uncertain;
  return (
    <FinanceDialog
      title={`${editing ? "Редагувати" : "Додати"} ${payment ? "платіж" : "витрату"}`}
      onClose={onClose}
      locked={locked}
    >
      <form onSubmit={submit} className="space-y-4">
        <Notice kind="error">{error}</Notice>
        {uncertain && (
          <p role="alert" className="text-sm">
            Поля заблоковані до підтвердження попереднього запиту. Повторне
            надсилання використовує той самий ключ.
          </p>
        )}
        <fieldset disabled={locked} className="space-y-4">
          {payment ? (
            <>
              {!editing && !initialInvoice && has("invoices.manage") && (
                <FinanceLookup
                  resource="invoices"
                  fixedProject={projectId}
                  label="Рахунок"
                  value={values.invoice_id}
                  onChange={(value, item) => {
                    change("invoice_id", value);
                    setInvoice(item);
                  }}
                />
              )}
              <p className="font-bold">
                {operation?.invoice_number || selectedInvoice?.invoice_number}
              </p>
              <ReconciliationWarning invoice={balance} />
              {balance && (
                <dl className="rounded-xl bg-canvas-soft p-3 text-sm">
                  <dt>Сума рахунку</dt>
                  <dd>
                    {money(
                      balance.invoice_amount ?? balance.amount,
                      selectedInvoice?.currency || values.currency,
                    )}
                  </dd>
                  <dt>Сплачено</dt>
                  <dd>
                    {money(
                      reconciliationRequired(balance)
                        ? null
                        : (balance.confirmed_paid_amount ??
                            balance.paid_amount),
                      selectedInvoice?.currency || values.currency,
                    )}
                  </dd>
                  <dt>Залишок</dt>
                  <dd>
                    {money(
                      reconciliationRequired(balance)
                        ? null
                        : balance.outstanding_amount,
                      selectedInvoice?.currency || values.currency,
                    )}
                  </dd>
                </dl>
              )}
              <Field label="Валюта">
                <Input
                  readOnly
                  value={operation?.currency || selectedInvoice?.currency || ""}
                />
              </Field>
            </>
          ) : (
            <>
              {!projectId && (
                <Field label="Тип витрати">
                  <Select
                    value={values.scope}
                    onChange={(e) => change("scope", e.target.value)}
                  >
                    {["company", "project"]
                      .filter((scope) =>
                        has(
                          `expenses.${scope}.${editing ? "update" : "create"}`,
                        ),
                      )
                      .map((scope) => (
                        <option key={scope} value={scope}>
                          {scope === "company"
                            ? "Загальна витрата фірми"
                            : "Витрата проєкту"}
                        </option>
                      ))}
                  </Select>
                </Field>
              )}
              {values.scope === "project" && !projectId && (
                <FinanceLookup
                  resource="projects"
                  label="Проєкт"
                  value={values.project_id}
                  onChange={(v) => change("project_id", v)}
                />
              )}
              <FinanceLookup
                resource="expense-categories"
                activeOnly
                label="Категорія"
                value={values.category_id}
                onChange={(v) => change("category_id", v)}
              />
              <CurrencyFilter
                required
                disabled={editing}
                value={values.currency}
                onChange={(v) => change("currency", v)}
              />
            </>
          )}
          <Field label="Сума">
            <Input
              required
              inputMode="decimal"
              value={values.amount}
              onChange={(e) => change("amount", e.target.value)}
            />
          </Field>
          <Field label={payment ? "Дата надходження" : "Дата витрати"}>
            <Input
              required
              type="date"
              value={values[payment ? "payment_date" : "expense_date"]}
              onChange={(e) =>
                change(
                  payment ? "payment_date" : "expense_date",
                  e.target.value,
                )
              }
            />
          </Field>
          <Field label="Номер документа / платежу">
            <Input
              maxLength={255}
              value={values.reference}
              onChange={(e) => change("reference", e.target.value)}
            />
          </Field>
          <Field label="Примітка">
            <textarea
              className="w-full rounded-xl border border-outline p-3"
              maxLength={50000}
              value={values.description}
              onChange={(e) => change("description", e.target.value)}
            />
          </Field>
        </fieldset>
        {editing && error && (
          <Button variant="outline" onClick={onClose}>
            Закрити та оновити операцію
          </Button>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={locked} onClick={onClose}>
            Скасувати
          </Button>
          <Button
            type="submit"
            disabled={mutation.isPending || operation?.status === "voided"}
          >
            {mutation.isPending
              ? "Зберігаємо…"
              : uncertain
                ? "Повторити той самий запит"
                : "Зберегти"}
          </Button>
        </div>
      </form>
    </FinanceDialog>
  );
}
export function OperationVoidDialog({ kind, operation, onClose, onSuccess }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const mutation = useFinanceMutation();
  const busy = useRef(false);
  const payment = kind === "payments";
  return (
    <FinanceDialog
      title={payment ? "Скасувати платіж?" : "Скасувати витрату?"}
      onClose={onClose}
      locked={mutation.isPending}
    >
      <p className="text-sm">
        {payment
          ? "Скасований платіж не буде враховуватися у фінансових підсумках. Інформація про нього залишиться в історії."
          : "Скасована витрата не буде враховуватися у фінансових підсумках. Інформація про неї залишиться в історії."}
      </p>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy.current || !reason.trim()) return;
          busy.current = true;
          try {
            await mutation.mutateAsync({
              kind,
              action: "void",
              id: operation.id,
              payload: { reason: reason.trim() },
            });
            onSuccess("Операцію скасовано");
            onClose();
          } catch (failure) {
            setError(operationError(failure));
          } finally {
            busy.current = false;
          }
        }}
      >
        <Notice kind="error">{error}</Notice>
        <Field label="Причина скасування">
          <Input
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={50000}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Закрити
          </Button>
          <Button type="submit" disabled={mutation.isPending || !reason.trim()}>
            {payment ? "Скасувати платіж" : "Скасувати витрату"}
          </Button>
        </div>
      </form>
    </FinanceDialog>
  );
}
export function OperationDetailsDialog({ kind, operation, onClose }) {
  const payment = kind === "payments";
  const query = useFinanceQuery(
    payment ? "paymentDetail" : "expenseDetail",
    {},
    true,
    operation.id,
  );
  const row = query.data;
  const canceled = row?.status === "voided";
  const DirectionIcon = payment ? ArrowDownLeft : ArrowUpRight;

  return (
    <FinanceDialog title={payment ? "Надходження" : "Витрата"} onClose={onClose}>
      <FinanceState query={query}>
        {row && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-outline bg-canvas-soft p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-ink">
                  <DirectionIcon className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-copy-muted">Сума операції</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {money(row.amount, row.currency)}
                  </p>
                </div>
              </div>
              <StatusBadge status={canceled ? "canceled" : "completed"}>
                {canceled ? "Скасовано" : "Підтверджено"}
              </StatusBadge>
            </div>

            <dl className="grid gap-x-5 gap-y-3 rounded-xl border border-outline p-4 sm:grid-cols-2">
              <OperationDetail label={payment ? "Дата надходження" : "Дата витрати"}>
                {formatDate(payment ? row.payment_date : row.expense_date)}
              </OperationDetail>
              <OperationDetail label="Валюта">{row.currency}</OperationDetail>
              {payment ? (
                <OperationDetail label="Рахунок">{row.invoice_number}</OperationDetail>
              ) : (
                <OperationDetail label="Категорія">{row.category?.name}</OperationDetail>
              )}
              <OperationDetail label="Номер документа">{row.reference}</OperationDetail>
              {row.client_id && (
                <OperationDetail label="Клієнт"><FinanceEntityName id={row.client_id} type="clients" /></OperationDetail>
              )}
              {row.project_id && (
                <OperationDetail label="Проєкт"><FinanceEntityName id={row.project_id} type="projects" /></OperationDetail>
              )}
              <OperationDetail label="Опис" className="sm:col-span-2">{row.description}</OperationDetail>
            </dl>

            {canceled && (
              <dl className="rounded-xl border border-outline bg-canvas-soft p-4">
                <OperationDetail label="Причина скасування">{row.void_reason}</OperationDetail>
              </dl>
            )}

            <details className="rounded-xl border border-outline">
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Службові дані</summary>
              <dl className="grid gap-x-5 gap-y-3 border-t border-outline p-4 sm:grid-cols-2">
                <OperationDetail label="Створено">{row.created_at}</OperationDetail>
                <OperationDetail label="Автор (ідентифікатор)">{row.created_by_user_id}</OperationDetail>
                <OperationDetail label="Оновлено">{row.updated_at}</OperationDetail>
                {canceled && (
                  <>
                    <OperationDetail label="Скасовано">{row.voided_at}</OperationDetail>
                    <OperationDetail label="Скасував (ідентифікатор)">{row.voided_by_user_id}</OperationDetail>
                  </>
                )}
              </dl>
            </details>
          </div>
        )}
      </FinanceState>
    </FinanceDialog>
  );
}

function OperationDetail({ label, children, className }) {
  return (
    <div className={className}>
      <dt className="text-xs text-copy-muted">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm font-medium [overflow-wrap:anywhere]">
        {children ?? "—"}
      </dd>
    </div>
  );
}
