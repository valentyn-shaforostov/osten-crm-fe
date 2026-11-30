import { OpenRow } from "@/components/ui/row-open";
import { DataTable } from "@/components/ui/data-table";
import { QuickInvoicePayment } from "./QuickInvoicePayment";
import { reconciliationRequired } from "@/features/finances/utils/finance";
import { Download, FileCheck2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PAYMENT_STATUSES,
  paymentStatusClass,
} from "@/features/invoices/utils/invoiceLabels";
import { formatMoney } from "@/features/invoices/utils/money";

const invoiceDateFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function invoiceDate(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? invoiceDateFormatter.format(date) : "—";
}

export function InvoicesTable({
  invoices,
  canEdit,
  enableActs = false,
  downloadingId,
  onView,
  onEdit,
  onDownload,
  onDelete,
  onAct,
}) {
  if (!invoices.length)
    return (
      <div className="p-12 text-center text-sm text-copy-muted">
        Рахунків ще немає
      </div>
    );
  return (
    <div className="min-w-0">
      <DataTable mobile="scroll" className="data-table w-full  text-left ">
        <thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted">
          <tr>
            {[
              "Номер рахунку",
              "Дата виставлення",
              "Термін оплати",
              "Призначення",
              "Сума",
              "Оплачено",
              "Залишок",
              "Статус",
              "Дії",
            ].map((item) => (
              <th key={item} className="  font-semibold">
                {item}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <OpenRow key={invoice.id} onOpen={() => onView(invoice)} className="border-b border-outline last:border-0"><td className="font-bold">
                <button
                  type="button"
                  className="text-left hover:underline focus-visible:outline focus-visible:outline-2"
                  aria-label={`Переглянути ${invoice.invoice_number}`}
                  onClick={() => onView(invoice)}
                >
                  {invoice.invoice_number}
                </button>
              </td>
              <td className=" ">{invoiceDate(invoice.issue_date)}</td>
              <td className=" ">{invoiceDate(invoice.due_date)}</td>
              <td
                className="max-w-56 [overflow-wrap:anywhere]"
                title={invoice.description}
              >
                {invoice.description}
              </td>
              <td className="  font-semibold">
                {formatMoney(invoice.amount, invoice.currency)}
              </td>
              <td className=" ">
                {reconciliationRequired(invoice)
                  ? "Не підтверджено"
                  : formatMoney(invoice.paid_amount, invoice.currency)}
              </td>
              <td className=" ">
                {reconciliationRequired(invoice)
                  ? "Не підтверджено"
                  : formatMoney(invoice.outstanding_amount, invoice.currency)}
              </td>
              <td className=" ">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${paymentStatusClass(invoice.payment_status)}`}
                >
                  {reconciliationRequired(invoice)
                    ? "Потрібна звірка оплат"
                    : PAYMENT_STATUSES[invoice.payment_status] ||
                      invoice.payment_status}
                </span>
              </td>
              <td className=" ">
                <div className="flex w-max items-center gap-0.5 [&>button]:size-7 [&>button]:shrink-0 [&>div>button]:shrink-0">

                  {canEdit && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Редагувати ${invoice.invoice_number}`}
                      onClick={() => onEdit(invoice)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Завантажити PDF ${invoice.invoice_number}`}
                    disabled={downloadingId === invoice.id}
                    onClick={() => onDownload(invoice)}
                  >
                    <Download
                      className={`size-4 ${downloadingId === invoice.id ? "animate-bounce" : ""}`}
                    />
                  </Button>
                  {enableActs && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Акт виконаних робіт ${invoice.invoice_number}`}
                      onClick={() => onAct(invoice)}
                    >
                      <FileCheck2 className="size-4" />
                    </Button>
                  )}
                  {canEdit && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Видалити ${invoice.invoice_number}`}
                      onClick={() => onDelete(invoice)}
                    >
                      <Trash2 className="size-4 text-danger" />
                    </Button>
                  )}
                <QuickInvoicePayment invoice={invoice} onHistory={onView} readOnly={!canEdit} mode="menu" />
                  <QuickInvoicePayment invoice={invoice} onHistory={onView} readOnly={!canEdit} mode="payment" />
                </div>
              </td>
            </OpenRow>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
