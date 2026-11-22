import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { listResult } from "@/lib/api-data";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { presetRange } from "@/features/reports/utils/reportFilters";
import {
  financeScope,
  money,
  operationError,
  reconciliationRequired,
} from "../utils/finance";
export function FinanceDialog({ title, children, onClose, locked = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const root = ref.current?.closest('[role="dialog"]');
    if (!root?.contains(document.activeElement))
      root?.querySelector("input,select,textarea,button")?.focus();
    const keydown = (event) => {
      if (event.key === "Escape" && !locked) {
        event.stopPropagation();
        onClose();
      }
      if (event.key !== "Tab") return;
      const elements = [
        ...root.querySelectorAll(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ),
      ];
      const first = elements[0],
        last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    root?.addEventListener("keydown", keydown);
    return () => {
      root?.removeEventListener("keydown", keydown);
      previous?.focus();
    };
  }, [onClose, locked]);
  return (
    <Modal open title={title} onClose={() => !locked && onClose()}>
      <div ref={ref} className="max-h-[75vh] overflow-y-auto space-y-4">
        {children}
      </div>
    </Modal>
  );
}
export function FinanceState({ query, children }) {
  if (query.isPending)
    return (
      <p role="status" className="p-8">
        Завантажуємо фінансові дані…
      </p>
    );
  if (query.isError)
    return (
      <div role="alert" className="p-5 text-danger">
        {operationError(query.error)}
        <Button variant="outline" onClick={() => query.refetch()}>
          Оновити
        </Button>
      </div>
    );
  return children;
}
export function FinancePagination({ data, page, onPage }) {
  if (!data) return null;
  const pages = Math.max(1, Math.ceil(data.total / data.page_size));
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 p-3 text-sm">
      <span>
        Усього: {data.total}. Сторінка {page} / {pages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Назад
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Далі
      </Button>
    </div>
  );
}
export function FinancePeriod({ filters, onChange }) {
  return (
    <>
      <Field label="Період">
        <Select
          defaultValue="month"
          onChange={(e) =>
            e.target.value !== "custom" && onChange(presetRange(e.target.value))
          }
        >
          {[
            ["today", "Сьогодні"],
            ["week", "Цей тиждень"],
            ["month", "Цей місяць"],
            ["previous", "Минулий місяць"],
            ["custom", "Довільний період"],
          ].map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      {["date_from", "date_to"].map((key) => (
        <Field key={key} label={key === "date_from" ? "Від" : "До"}>
          <Input
            type="date"
            value={filters[key] || ""}
            onChange={(e) => onChange({ [key]: e.target.value })}
          />
        </Field>
      ))}
    </>
  );
}
export function CurrencyFilter({
  value,
  onChange,
  required = false,
  disabled = false,
}) {
  return (
    <Field label="Валюта">
      <Select
        required={required}
        disabled={disabled}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      >
        {!required && <option value="">Усі валюти</option>}
        {["UAH", "USD", "EUR"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </Select>
    </Field>
  );
}
export function FinanceLookup({
  resource,
  label,
  value,
  onChange,
  activeOnly = false,
  fixedProject,
}) {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const query = useQuery({
    queryKey: [
      "finances",
      financeScope(user),
      "lookup",
      resource,
      term,
      page,
      activeOnly,
      fixedProject,
    ],
    queryFn: async ({ signal }) =>
      listResult(
        await apiClient.get(
          fixedProject && resource === "invoices"
            ? `/projects/${encodeURIComponent(fixedProject)}/invoices`
            : `/${resource}`,
          {
            params: {
              ...(resource === "expense-categories"
                ? { is_active: activeOnly || undefined }
                : ["projects", "clients"].includes(resource)
                  ? { search: term || undefined }
                  : {}),
              page,
              page_size: 25,
            },
            signal,
          },
        ),
        resource,
      ),
    retry: false,
  });
  return (
    <div className="space-y-1">
      <Field label={label}>
        {!["expense-categories", "invoices"].includes(resource) && (
          <Input
            aria-label={`Пошук: ${label}`}
            placeholder="Пошук"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        )}
        <Select
          aria-label={label}
          value={value || ""}
          onChange={(e) =>
            onChange(
              e.target.value,
              query.data?.items.find((x) => x.id === e.target.value),
            )
          }
        >
          <option value="">Оберіть</option>
          {value && !query.data?.items.some((x) => x.id === value) && (
            <option value={value}>Вибраний запис</option>
          )}
          {!query.isError &&
            query.data?.items.map((x) => (
              <option key={x.id} value={x.id}>
                {x.invoice_number || x.name || x.full_name || x.id}
              </option>
            ))}
        </Select>
      </Field>
      {query.isError && (
        <p role="alert" className="text-sm text-danger">
          {operationError(query.error)}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={page <= 1 || query.isFetching}
          onClick={() => setPage(page - 1)}
        >
          Назад
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={
            !query.data || page * 25 >= query.data.total || query.isFetching
          }
          onClick={() => setPage(page + 1)}
        >
          Далі
        </Button>
      </div>
    </div>
  );
}
export function ReconciliationWarning({ invoice }) {
  return reconciliationRequired(invoice) ? (
    <div
      role="status"
      className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm"
    >
      <b>Потрібна звірка оплат</b>
      <p>
        За цим рахунком раніше були внесені дані про оплату вручну. Історія
        фактичних платежів потребує перевірки.
      </p>
    </div>
  ) : null;
}
export function FinanceSummaryCards({ data }) {
  const labels = {
    invoiced_amount: "Виставлено рахунків",
    received_payments: "Отримано від клієнтів",
    company_expenses: "Витрати фірми",
    project_expenses: "Витрати проєктів",
    total_expenses: "Усього витрат",
    cash_result: "Грошовий результат",
    outstanding_amount: "Поточна заборгованість",
    cash_result_before_overheads:
      "Грошовий результат проєкту до загальних витрат",
  };
  return (
    <div className="space-y-4">
      {!data?.by_currency?.length && (
        <p className="p-4 text-copy-muted">Немає даних за вибраний період</p>
      )}
      {data?.by_currency?.map((row) => (
        <section key={row.currency}>
          <h3 className="mb-2 font-bold">{row.currency}</h3>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Object.entries(labels)
              .filter(([key]) => Object.hasOwn(row, key))
              .map(([key, label]) => (
                <div
                  key={key}
                  className="rounded-xl border border-outline bg-surface p-4"
                >
                  <p className="text-sm text-copy-muted">{label}</p>
                  <p className="mt-2 text-xl font-bold">
                    {money(row[key], row.currency)}
                  </p>
                </div>
              ))}
          </div>
          {row.unreconciled_invoices_count > 0 && (
            <p className="mt-2 text-sm">
              Рахунків, що потребують звірки: {row.unreconciled_invoices_count}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
