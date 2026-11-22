import { QuickInvoicePayment } from "./QuickInvoicePayment";
import { reconciliationRequired } from "@/features/finances/utils/finance";
import { Download, Eye, FileCheck2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/api-data";
import {
  PAYMENT_STATUSES,
  paymentStatusClass,
} from "@/features/invoices/utils/invoiceLabels";
import { formatMoney } from "@/features/invoices/utils/money";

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
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1160px] text-left text-sm">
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
              <th key={item} className="px-3 py-3 font-semibold">
                {item}
              </th>
            ))}
            <th className="w-36 px-3 py-3" aria-label="Оплата" />
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr
              key={invoice.id}
              className="border-b border-outline last:border-0"
            >
              <td className="px-3 py-3 font-bold">{invoice.invoice_number}</td>
              <td className="px-3 py-3">{formatDate(invoice.issue_date)}</td>
              <td className="px-3 py-3">{formatDate(invoice.due_date)}</td>
              <td
                className="max-w-56 truncate px-3 py-3"
                title={invoice.description}
              >
                {invoice.description}
              </td>
              <td className="px-3 py-3 font-semibold">
                {formatMoney(invoice.amount, invoice.currency)}
              </td>
              <td className="px-3 py-3">
                {reconciliationRequired(invoice)
                  ? "Не підтверджено"
                  : formatMoney(invoice.paid_amount, invoice.currency)}
              </td>
              <td className="px-3 py-3">
                {reconciliationRequired(invoice)
                  ? "Не підтверджено"
                  : formatMoney(invoice.outstanding_amount, invoice.currency)}
              </td>
              <td className="px-3 py-3">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${paymentStatusClass(invoice.payment_status)}`}
                >
                  {reconciliationRequired(invoice)
                    ? "Потрібна звірка оплат"
                    : PAYMENT_STATUSES[invoice.payment_status] ||
                      invoice.payment_status}
                </span>
              </td>
              <td className="px-3 py-3">
                <div className="flex items-center gap-0.5">

                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Переглянути ${invoice.invoice_number}`}
                    onClick={() => onView(invoice)}
                  >
                    <Eye className="size-4" />
                  </Button>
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
                  </div>
              </td>
              <td className="w-36 whitespace-nowrap px-3 py-3"><QuickInvoicePayment invoice={invoice} onHistory={onView} readOnly={!canEdit} mode="payment" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
