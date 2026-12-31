import { ExportButton } from "@/features/exports/ExportButton";
import { paymentColumns, expenseColumns, debtColumns } from "@/features/exports/exportColumns";
import { paymentsApi, expensesApi, financesApi } from "../api/finances.api";
import { DataTable } from "@/components/ui/data-table";
import { Eye, Pencil, Ban } from "lucide-react";
import { FinanceEntityName } from "./FinanceEntityName";
import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Field, Select, Notice } from "@/components/ui/field";
import { presetRange, validDate } from "@/features/reports/utils/reportFilters";
import {
  useFinanceQuery,
  useFinanceMutation,
  useUncertainFinanceCreates,
} from "../hooks/useFinances";
import { money, reconciliationRequired, financeScope } from "../utils/finance";
import {
  FinanceLookup,
  FinancePagination,
  FinancePeriod,
  FinanceState,
  CurrencyFilter,
  ReconciliationWarning,
} from "./FinanceShared";
import {
  OperationFormDialog,
  OperationDetailsDialog,
  OperationVoidDialog,
} from "./OperationDialogs";
const paymentStatuses = {
  unpaid: "Не оплачено",
  partially_paid: "Частково оплачено",
  paid: "Оплачено",
};
export function OperationRegister(props) {
  const { user } = useAuth();
  return (
    <RegisterContent
      key={`${financeScope(user)}:${props.projectId || props.invoice?.id || "global"}`}
      {...props}
    />
  );
}
function RegisterContent({ kind, projectId, invoice, readOnly = false }) {
  const { hasPermission: has } = useAuth();
  const unresolved = useUncertainFinanceCreates(kind);
  const recovery = useFinanceMutation();
  const payments = kind === "payments",
    debts = kind === "debts";
  const [filters, setFilters] = useState({
    ...(!debts && !invoice ? presetRange() : {}),
    page: 1,
    page_size: 25,
    sort_by: debts
      ? "invoice_number"
      : payments
        ? "payment_date"
        : "expense_date",
    sort_order: "desc",
    currency: "",
    status: "",
    scope: !has("expenses.company.view")
      ? "project"
      : !has("expenses.project.view")
        ? "company"
        : "",
  });
  const [selection, setSelection] = useState(null);
  const [notice, setNotice] = useState("");
  const allowed = payments
    ? has("payments.view")
    : debts
      ? has("finances.debts.view")
      : has(`expenses.${projectId ? "project" : "company"}.view`) ||
        (!projectId && has("expenses.project.view"));
  const change = (patch) =>
    setFilters((old) => ({ ...old, ...patch, page: 1 }));
  const { scope, status, ...rest } = filters;
  const params = invoice
    ? { page: filters.page, page_size: 25, include_voided: true }
    : {
        ...rest,
        ...(!payments && !debts
          ? { scope: projectId ? "project" : scope, status }
          : !debts
            ? { status }
            : {}),
        ...(projectId ? { project_id: projectId } : {}),
      };
  const rangeError =
    !invoice &&
    !debts &&
    (!validDate(filters.date_from) ||
      !validDate(filters.date_to) ||
      filters.date_from > filters.date_to);
  const query = useFinanceQuery(
    invoice ? "invoicePayments" : kind,
    params,
    allowed && !rangeError,
    invoice?.id || invoice?.invoice_id,
  );
  const canCreate =
    !readOnly &&
    (payments
      ? has("payments.create")
      : !debts &&
        (projectId
          ? has("expenses.project.create")
          : has("expenses.company.create") || has("expenses.project.create")));
  const can = (row, action) =>
    !readOnly &&
    has(payments ? `payments.${action}` : `expenses.${row.scope}.${action}`);
  if (!allowed) return null;
  const rows = query.isError ? [] : query.data?.items || [];
  const summary = query.isError ? null : query.data?.summary;
  const headings = debts
    ? [
        "Клієнт",
        "Проєкт",
        "Рахунок",
        "Сума рахунку",
        "Сплачено",
        "Залишок",
        "Статус оплати",
        "Дії",
      ]
    : payments
      ? [
          "Дата",
          "Клієнт",
          "Проєкт",
          "Рахунок",
          "Сума",
          "Валюта",
          "Статус",
          "Примітка",
          "Дії",
        ]
      : [
          "Дата",
          "Категорія",
          "Тип витрати",
          "Проєкт",
          "Опис",
          "Сума",
          "Валюта",
          "Статус",
          "Дії",
        ];
  const entity = (id, type) => <FinanceEntityName id={id} type={type} />;
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title  ">
          {debts
            ? "Поточна заборгованість"
            : payments
              ? "Надходження"
              : "Витрати"}
        </h2>
        <ExportButton
          loadPage={(pageParams, signal) => invoice
            ? paymentsApi.invoice(invoice.id || invoice.invoice_id, pageParams, signal)
            : (payments ? paymentsApi.list : debts ? financesApi.debts : expensesApi.list)(pageParams, signal)}
          filters={params}
          columns={payments ? paymentColumns : debts ? debtColumns : expenseColumns}
          filename={kind}
          disabled={Boolean(rangeError)}
        />
        {canCreate && (
          <Button
            size="sm"
            disabled={
              unresolved.length > 0 ||
              (invoice &&
                (reconciliationRequired(summary || invoice) || !summary))
            }
            title={
              invoice && reconciliationRequired(summary || invoice)
                ? "Потрібна звірка оплат"
                : undefined
            }
            onClick={() => setSelection({ mode: "create" })}
          >
            {payments ? "Додати платіж" : "Додати витрату"}
          </Button>
        )}
      </div>
      <Notice>{notice}</Notice>
      {unresolved.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm"
        >
          <p>
            Результат попереднього створення невідомий. Спочатку повторіть
            незмінений запит. Нову операцію цього типу буде заблоковано до
            перевірки.
          </p>
          {unresolved.map((request) => (
            <Button
              key={request.key}
              disabled={recovery.isPending}
              variant="outline"
              onClick={async () => {
                try {
                  await recovery.mutateAsync(request);
                  setNotice("Результат операції підтверджено");
                } catch {
                  setNotice(
                    "Результат ще не підтверджено. Повторіть перевірку пізніше.",
                  );
                }
              }}
            >
              Перевірити / повторити запит
            </Button>
          ))}
        </div>
      )}
      {invoice && summary && (
        <>
          <ReconciliationWarning invoice={summary} />
          <p className="text-sm">
            Сплачено: {money(summary.confirmed_paid_amount, invoice.currency)} ·
            Залишок: {money(summary.outstanding_amount, invoice.currency)} ·{" "}
            {reconciliationRequired(summary)
              ? "Потрібна звірка оплат"
              : paymentStatuses[summary.payment_status]}
          </p>
        </>
      )}
      {!invoice && (
        <div className={`grid rounded-xl border border-outline bg-surface ${projectId ? "project-finance-filters" : "gap-3 p-3 sm:grid-cols-2 xl:grid-cols-4"}`}>
          {!debts && <FinancePeriod filters={filters} onChange={change} />}
          <CurrencyFilter
            value={filters.currency}
            onChange={(currency) => change({ currency })}
          />
          {!projectId && has("projects.view") && (
            <FinanceLookup
              resource="projects"
              label="Проєкт"
              value={filters.project_id}
              onChange={(project_id) => change({ project_id })}
            />
          )}
          {debts && has("clients.view") && (
            <FinanceLookup
              resource="clients"
              label="Клієнт"
              value={filters.client_id}
              onChange={(client_id) => change({ client_id })}
            />
          )}
          {payments && has("invoices.manage") && (
            <FinanceLookup
              resource="invoices"
              fixedProject={projectId}
              label="Рахунок"
              value={filters.invoice_id}
              onChange={(invoice_id) => change({ invoice_id })}
            />
          )}
          {!payments && !debts && (
            <>
              {has("expense_categories.view") && (
                <FinanceLookup
                  resource="expense-categories"
                  label="Категорія"
                  value={filters.category_id}
                  onChange={(category_id) => change({ category_id })}
                />
              )}
              {!projectId &&
                has("expenses.company.view") &&
                has("expenses.project.view") && (
                  <Field label="Тип витрати">
                    <Select
                      value={scope}
                      onChange={(e) => change({ scope: e.target.value })}
                    >
                      <option value="">Усі доступні</option>
                      <option value="company">Загальна витрата фірми</option>
                      <option value="project">Витрата проєкту</option>
                    </Select>
                  </Field>
                )}
            </>
          )}
          <Field label={debts ? "Статус оплати" : "Статус операції"}>
            <Select
              value={filters[debts ? "payment_status" : "status"] || ""}
              onChange={(e) =>
                change({
                  [debts ? "payment_status" : "status"]: e.target.value,
                })
              }
            >
              <option value="">Усі</option>
              {Object.entries(
                debts
                  ? paymentStatuses
                  : { confirmed: "Підтверджено", voided: "Скасовано" },
              ).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Сортування">
            <Select
              value={filters.sort_by}
              onChange={(e) => change({ sort_by: e.target.value })}
            >
              {(debts
                ? [
                    ["invoice_number", "Рахунок"],
                    ["invoice_amount", "Сума"],
                    ["outstanding_amount", "Залишок"],
                  ]
                : [
                    [payments ? "payment_date" : "expense_date", "Дата"],
                    ["created_at", "Створено"],
                    ["amount", "Сума"],
                  ]
              ).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Порядок">
            <Select
              value={filters.sort_order}
              onChange={(e) => change({ sort_order: e.target.value })}
            >
              <option value="desc">За спаданням</option>
              <option value="asc">За зростанням</option>
            </Select>
          </Field>
        </div>
      )}
      {rangeError ? (
        <p role="alert">Перевірте початок і кінець періоду</p>
      ) : (
        <FinanceState query={query}>
          <div className="overflow-hidden rounded-xl border border-outline bg-surface">
            <DataTable mobile="scroll" className="data-table w-full  text-left ">
              <thead className="bg-canvas-soft">
                <tr>
                  {headings.map((x) => (
                    <th key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const cells = debts
                    ? [
                        entity(row.client_id, "clients"),
                        entity(row.project_id, "projects"),
                        row.invoice_number,
                        money(row.invoice_amount, row.currency),
                        money(row.confirmed_paid_amount, row.currency),
                        money(row.outstanding_amount, row.currency),
                        reconciliationRequired(row)
                          ? `Потрібна звірка оплат${row.legacy_payment_status ? ` · Історично: ${paymentStatuses[row.legacy_payment_status]}` : ""}`
                          : paymentStatuses[row.payment_status] ||
                            "Не підтверджено",
                      ]
                    : payments
                      ? [
                          row.payment_date,
                          entity(row.client_id, "clients"),
                          entity(row.project_id, "projects"),
                          row.invoice_number,
                          money(row.amount, row.currency),
                          row.currency,
                          row.status === "voided"
                            ? "Скасовано"
                            : "Підтверджено",
                          row.description || "—",
                        ]
                      : [
                          row.expense_date,
                          row.category?.name,
                          row.scope === "company"
                            ? "Загальна витрата фірми"
                            : "Витрата проєкту",
                          entity(row.project_id, "projects"),
                          row.description || "—",
                          money(row.amount, row.currency),
                          row.currency,
                          row.status === "voided"
                            ? "Скасовано"
                            : "Підтверджено",
                        ];
                  return (
                    <tr
                      key={row.id || row.invoice_id}
                      className="border-t border-outline"
                    >
                      {cells.map((cell, index) => (
                        <td key={index} className={`p-3 ${payments && [0,3,4,5,6].includes(index) ? "whitespace-nowrap" : "max-w-64 break-words"}`}>
                          {cell}
                        </td>
                      ))}
                      <td>
                        <div className={`flex gap-1 ${invoice ? "flex-nowrap" : "flex-wrap"}`}>
                          {debts ? (
                            <>
                              {has("payments.create") && (
                                <Button
                                  size="sm"
                                  disabled={reconciliationRequired(row)}
                                  onClick={() =>
                                    setSelection({
                                      mode: "create",
                                      invoice: {
                                        ...row,
                                        id: row.invoice_id,
                                        amount: row.invoice_amount,
                                      },
                                    })
                                  }
                                >
                                  Додати платіж
                                </Button>
                              )}
                            </>
                          ) : (
                            <>
                              <Button size="icon" className="size-9 shrink-0" variant="ghost" title="Деталі" aria-label="Деталі" onClick={() => setSelection({ mode: "view", row })}><Eye className="size-4" /></Button>
                              {row.status !== "voided" &&
                                can(row, "update") && (
                                  <Button size="icon" className="size-9 shrink-0" variant="ghost" title="Редагувати" aria-label="Редагувати" onClick={() => setSelection({ mode: "edit", row })}><Pencil className="size-4" /></Button>
                                )}
                              {row.status !== "voided" && can(row, "void") && (
                                <Button size="icon" className="size-9 shrink-0" variant="ghost" title="Скасувати" aria-label="Скасувати" onClick={() => setSelection({ mode: "void", row })}><Ban className="size-4" /></Button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>
            {!rows.length && (
              <p className="p-8 text-center text-copy-muted">
                Операцій не знайдено
              </p>
            )}
            <FinancePagination
              data={query.data}
              page={filters.page}
              onPage={(page) => setFilters((old) => ({ ...old, page }))}
            />
          </div>
        </FinanceState>
      )}
      {selection && ["create", "edit"].includes(selection.mode) && (
        <OperationFormDialog
          kind={debts ? "payments" : kind}
          operation={selection.row}
          invoice={selection.invoice || invoice}
          projectId={projectId}
          onClose={() => setSelection(null)}
          onSuccess={setNotice}
        />
      )}
      {selection?.mode === "view" && (
        <OperationDetailsDialog
          kind={kind}
          operation={selection.row}
          onClose={() => setSelection(null)}
        />
      )}
      {selection?.mode === "void" && (
        <OperationVoidDialog
          kind={kind}
          operation={selection.row}
          onClose={() => setSelection(null)}
          onSuccess={setNotice}
        />
      )}
    </section>
  );
}
