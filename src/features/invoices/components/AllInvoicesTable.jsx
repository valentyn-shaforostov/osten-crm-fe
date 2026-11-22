import { QuickInvoicePayment } from "./QuickInvoicePayment";
import { reconciliationRequired } from "@/features/finances/utils/finance";
import { Download, Eye, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/api-data";
import {
  PAYMENT_STATUSES,
  paymentStatusClass,
} from "@/features/invoices/utils/invoiceLabels";
import { formatMoney } from "@/features/invoices/utils/money";

const cellClass = "px-1.5 py-2 sm:px-2 lg:px-3 lg:py-3";

export function AllInvoicesTable({
  invoices,
  downloadingId,
  onView,
  onEdit,
  onDownload,
}) {
  if (!invoices.length)
    return (
      <div className="p-14 text-center text-sm text-copy-muted">
        Рахунків не знайдено
      </div>
    );

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left text-[11px] sm:text-xs lg:min-w-[1120px] lg:text-sm xl:min-w-[1360px]">
        <thead className="border-b border-outline bg-canvas-soft/60 text-[10px] text-copy-muted sm:text-[11px] lg:text-xs">
          <tr>
            {[
              "Номер рахунку",
              "Проєкт",
              "Клієнт",
              "Дата виставлення",
              "Термін оплати",
              "Сума",
              "Оплачено",
              "Залишок",
              "Валюта",
              "Статус",
              "Дії",
            ].map((item) => (
              <th key={item} className={`${cellClass} font-semibold`}>
                {item}
              </th>
            ))}
            <th className="w-36 px-3 py-3" aria-label="Оплата" />
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => {
            const projectArchived = Boolean(invoice.project?.archived_at);


            return (
              <tr
                key={invoice.id}
                className="border-b border-outline last:border-0"
              >
                <td className={`${cellClass} font-bold`}>
                  {invoice.invoice_number}
                </td>
                <td className={cellClass}>
                  <Link
                    className="font-semibold hover:underline"
                    to={`/projects/${invoice.project?.id || invoice.project_id}`}
                  >
                    <span className="block text-[10px] text-copy-faint lg:text-xs">
                      {invoice.project?.project_number}
                    </span>
                    {invoice.project?.name || "—"}
                    {projectArchived && (
                      <span className="ml-1 text-[9px] text-copy-faint lg:text-[10px]">
                        (архів)
                      </span>
                    )}
                  </Link>
                </td>
                <td className={cellClass}>
                  <Link
                    className="font-semibold hover:underline"
                    to={`/clients/${invoice.client?.id || invoice.client_id}`}
                  >
                    {invoice.client?.name || "—"}
                  </Link>
                </td>
                <td className={cellClass}>{formatDate(invoice.issue_date)}</td>
                <td className={cellClass}>{formatDate(invoice.due_date)}</td>
                <td className={`${cellClass} font-semibold`}>
                  {formatMoney(invoice.amount, invoice.currency)}
                </td>
                <td className={cellClass}>
                  {reconciliationRequired(invoice)
                    ? "Не підтверджено"
                    : formatMoney(invoice.paid_amount, invoice.currency)}
                </td>
                <td className={cellClass}>
                  {reconciliationRequired(invoice)
                    ? "Не підтверджено"
                    : formatMoney(invoice.outstanding_amount, invoice.currency)}
                </td>
                <td className={`${cellClass} font-semibold`}>
                  {invoice.currency}
                </td>
                <td className={cellClass}>
                  <span
                    className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-semibold lg:px-2 lg:py-1 lg:text-xs ${paymentStatusClass(invoice.payment_status)}`}
                  >
                    {reconciliationRequired(invoice)
                      ? "Потрібна звірка оплат"
                      : PAYMENT_STATUSES[invoice.payment_status] ||
                        invoice.payment_status}
                  </span>
                </td>
                <td className={cellClass}>
                  <div className="flex items-center gap-0.5">
                    
                    <Button
                      className="size-8 lg:size-10"
                      size="icon"
                      variant="ghost"
                      aria-label={`Переглянути ${invoice.invoice_number}`}
                      onClick={() => onView(invoice)}
                    >
                      <Eye className="size-3.5 lg:size-4" />
                    </Button>
                    {!projectArchived && (
                      <Button
                        className="size-8 lg:size-10"
                        size="icon"
                        variant="ghost"
                        aria-label={`Редагувати ${invoice.invoice_number}`}
                        onClick={() => onEdit(invoice)}
                      >
                        <Pencil className="size-3.5 lg:size-4" />
                      </Button>
                    )}
                    <Button
                      className="size-8 lg:size-10"
                      size="icon"
                      variant="ghost"
                      aria-label={`Завантажити PDF ${invoice.invoice_number}`}
                      disabled={downloadingId === invoice.id}
                      onClick={() => onDownload(invoice)}
                    >
                      <Download
                        className={`size-3.5 lg:size-4 ${downloadingId === invoice.id ? "animate-bounce" : ""}`}
                      />
                    </Button>

                  <QuickInvoicePayment invoice={invoice} onHistory={onView} readOnly={projectArchived} mode="menu" />
                  </div>
                </td>
              <td className="w-36 whitespace-nowrap px-3 py-3"><QuickInvoicePayment invoice={invoice} onHistory={onView} readOnly={projectArchived} mode="payment" /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
