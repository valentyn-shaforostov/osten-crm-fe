import { OperationRegister } from "@/features/finances/components/OperationRegister";
import { ReconciliationWarning } from "@/features/finances/components/FinanceShared";
import { reconciliationRequired } from "@/features/finances/utils/finance";
import { formatDate } from "@/lib/api-data";
import { formatMoney } from "@/features/invoices/utils/money";
import {
  PAYMENT_STATUSES,
  paymentStatusClass,
} from "@/features/invoices/utils/invoiceLabels";

export function InvoiceDetails({ invoice, project }) {
  return (
    <div className="space-y-4">
      <ReconciliationWarning invoice={invoice} />
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold">{invoice.invoice_number}</h3>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentStatusClass(invoice.payment_status)}`}
        >
          {reconciliationRequired(invoice)
            ? "Потрібна звірка оплат"
            : PAYMENT_STATUSES[invoice.payment_status] ||
              invoice.payment_status}
        </span>
      </div>
      <dl className="grid gap-px overflow-hidden rounded-xl bg-outline sm:grid-cols-2">
        <Detail label="Проєкт" value={project.name} />
        <Detail
          label="Клієнт"
          value={project.client?.name || project.client_name}
        />
        <Detail
          label="Дата виставлення"
          value={formatDate(invoice.issue_date)}
        />
        <Detail label="Термін оплати" value={formatDate(invoice.due_date)} />
        <Detail label="Призначення" value={invoice.description} />
        <Detail
          label="Сума"
          value={formatMoney(invoice.amount, invoice.currency)}
        />
        <Detail
          label="Оплачено"
          value={
            reconciliationRequired(invoice)
              ? "Не підтверджено"
              : formatMoney(invoice.paid_amount, invoice.currency)
          }
        />
        <Detail
          label="Залишок"
          value={
            reconciliationRequired(invoice)
              ? "Не підтверджено"
              : formatMoney(invoice.outstanding_amount, invoice.currency)
          }
        />
        <Detail label="Валюта" value={invoice.currency} />
        <Detail label="Створено" value={formatDate(invoice.created_at)} />
        <Detail label="Оновлено" value={formatDate(invoice.updated_at)} />
      </dl>
      <div>
        <h4 className="text-sm font-bold">Внутрішні примітки</h4>
        <p className="mt-2 whitespace-pre-wrap text-sm text-copy-muted">
          {invoice.notes || "Приміток немає"}
        </p>
      </div>
      <OperationRegister
        key={invoice.id}
        kind="payments"
        invoice={invoice}
        readOnly={project.is_archived || Boolean(project.archived_at)}
      />
    </div>
  );
}
function Detail({ label, value }) {
  return (
    <div className="bg-surface p-3">
      <dt className="text-[10px] font-semibold uppercase text-copy-faint">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold">{value || "—"}</dd>
    </div>
  );
}
