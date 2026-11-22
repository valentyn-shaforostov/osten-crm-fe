import { ProjectFinanceExtension } from "@/features/finances/components/ProjectFinanceExtension";
import { Plus } from "lucide-react";
import { useState } from "react";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { DeleteInvoiceDialog } from "@/features/invoices/components/DeleteInvoiceDialog";
import { FinanceSummary } from "@/features/invoices/components/FinanceSummary";
import { InvoiceDetails } from "@/features/invoices/components/InvoiceDetails";
import { InvoiceFilters } from "@/features/invoices/components/InvoiceFilters";
import { InvoiceForm } from "@/features/invoices/components/InvoiceForm";
import { InvoicesTable } from "@/features/invoices/components/InvoicesTable";
import { InvoiceActManager } from "@/features/invoices/components/acts/InvoiceActManager";
import {
  useFinanceSummary,
  useInvoice,
  useInvoiceMutations,
  useInvoices,
} from "@/features/invoices/hooks/useInvoices";
import { downloadPdfResponse } from "@/features/invoices/utils/money";
import { errorMessage } from "@/lib/api-data";

const defaults = {
  payment_status: "",
  currency: "",
  issue_date: "",
  due_date: "",
  sort: "issue_date",
  order: "desc",
  page: 1,
  page_size: 20,
};
export function ProjectFinanceTab({ project, enabled }) {
  const [filters, setFilters] = useState(defaults);
  const [editing, setEditing] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [actInvoice, setActInvoice] = useState(null);
  const [notice, setNotice] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const archived = project.is_archived || Boolean(project.archived_at);
  const canEdit = enabled && !archived;
  const invoices = useInvoices(project.id, filters, enabled);
  const summary = useFinanceSummary(project.id, enabled);
  const detail = useInvoice(project.id, viewingId, enabled);
  const mutations = useInvoiceMutations(project.id);
  const changeFilter = (key, value) => {
    if (key === "sorting") {
      const [sort, order] = value.split(":");
      setFilters((current) => ({ ...current, sort, order, page: 1 }));
    } else setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  };
  const save = async (data) => {
    try {
      editing?.id
        ? await mutations.update.mutateAsync({ invoiceId: editing.id, data })
        : await mutations.create.mutateAsync(data);
      setEditing(null);
      setNotice({
        text: editing?.id ? "Рахунок оновлено." : "Рахунок створено.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text: errorMessage(error, "Не вдалося зберегти рахунок"),
      });
      throw error;
    }
  };
  const remove = async () => {
    try {
      await mutations.remove.mutateAsync(deleting.id);
      setDeleting(null);
      setNotice({ text: "Рахунок видалено." });
    } catch (error) {
      setDeleting(null);
      setNotice({
        kind: "error",
        text: errorMessage(error, "Не вдалося видалити рахунок"),
      });
    }
  };
  const markAsPaid = (invoice) => setViewingId(invoice.id);
  const download = async (invoice) => {
    setDownloadingId(invoice.id);
    try {
      const response = await mutations.pdf.mutateAsync(invoice.id);
      downloadPdfResponse(response, invoice.invoice_number);
    } catch (error) {
      setNotice({
        kind: "error",
        text: errorMessage(error, "Не вдалося сформувати PDF рахунку"),
      });
    } finally {
      setDownloadingId(null);
    }
  };
  const totalPages = Math.max(
    1,
    Math.ceil((invoices.data?.total || 0) / filters.page_size),
  );
  return (
    <div className="space-y-5">
      <ProjectFinanceExtension project={project} />
      {enabled && <FinanceSummary query={summary} />}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Рахунки</h2>
        {canEdit && (
          <Button size="sm" onClick={() => setEditing({})}>
            <Plus className="size-4" />
            Створити рахунок
          </Button>
        )}
      </div>
      <Notice kind={notice?.kind}>{notice?.text}</Notice>
      <Card>
        <InvoiceFilters filters={filters} onChange={changeFilter} />
        {!enabled ? null : invoices.isPending ? (
          <BrandLoader label="Завантажуємо рахунки…" />
        ) : invoices.isError ? (
          <div className="p-10 text-center text-danger">
            {errorMessage(invoices.error, "Не вдалося завантажити рахунки")}
          </div>
        ) : (
          <InvoicesTable
            invoices={invoices.data.items}
            canEdit={canEdit}
            enableActs={enabled}
            downloadingId={downloadingId}
            markingPaidId={
              mutations.update.isPending
                ? mutations.update.variables?.invoiceId
                : null
            }
            onView={(item) => setViewingId(item.id)}
            onEdit={setEditing}
            onDownload={download}
            onDelete={setDeleting}
            onMarkPaid={markAsPaid}
            onAct={setActInvoice}
          />
        )}
        {!invoices.isPending &&
          !invoices.isError &&
          invoices.data.total > filters.page_size && (
            <div className="flex items-center justify-end gap-2 border-t border-outline p-3">
              <Button
                size="sm"
                variant="outline"
                disabled={filters.page <= 1}
                onClick={() =>
                  setFilters((current) => ({
                    ...current,
                    page: current.page - 1,
                  }))
                }
              >
                Назад
              </Button>
              <span className="text-xs">
                {filters.page} / {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={filters.page >= totalPages}
                onClick={() =>
                  setFilters((current) => ({
                    ...current,
                    page: current.page + 1,
                  }))
                }
              >
                Далі
              </Button>
            </div>
          )}
      </Card>
      <Modal
        open={editing !== null}
        title={editing?.id ? "Редагування рахунку" : "Новий рахунок"}
        onClose={() => setEditing(null)}
      >
        <InvoiceForm
          invoice={editing?.id ? editing : null}
          onSubmit={save}
          onCancel={() => setEditing(null)}
          isPending={mutations.create.isPending || mutations.update.isPending}
        />
      </Modal>
      <Modal
        open={Boolean(viewingId)}
        title="Рахунок"
        className="min-w-0 max-w-[1400px]"
        onClose={() => setViewingId(null)}
      >
        {detail.isPending ? (
          <BrandLoader label="Завантажуємо рахунок…" />
        ) : detail.isError ? (
          <p className="text-danger">{errorMessage(detail.error)}</p>
        ) : detail.data ? (
          <InvoiceDetails invoice={detail.data} project={project} />
        ) : null}
      </Modal>
      <DeleteInvoiceDialog
        invoice={deleting}
        isPending={mutations.remove.isPending}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
      {actInvoice && (
        <InvoiceActManager
          invoice={actInvoice}
          project={project}
          onClose={() => setActInvoice(null)}
        />
      )}
    </div>
  );
}
