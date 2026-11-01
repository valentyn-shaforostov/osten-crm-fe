import { useEffect, useState } from "react";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { DeleteInvoiceActDialog } from "@/features/invoices/components/acts/DeleteInvoiceActDialog";
import { InvoiceActDetails } from "@/features/invoices/components/acts/InvoiceActDetails";
import { InvoiceActForm } from "@/features/invoices/components/acts/InvoiceActForm";
import { useInvoiceAct, useInvoiceActMutations } from "@/features/invoices/hooks/useInvoiceActs";
import { downloadActPdfResponse } from "@/features/invoices/utils/money";
import { errorMessage } from "@/lib/api-data";

export function InvoiceActManager({ invoice, project, onClose }) {
  const query = useInvoiceAct(project.id, invoice.id); const mutations = useInvoiceActMutations(project.id, invoice.id); const [editing, setEditing] = useState(false); const [deleting, setDeleting] = useState(false); const [previewUrl, setPreviewUrl] = useState(null); const [notice, setNotice] = useState(null); const missing = query.error?.status === 404; const archived = project.is_archived || Boolean(project.archived_at);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const save = async (data) => { try { if (missing) await mutations.create.mutateAsync(data); else await mutations.update.mutateAsync(data); setEditing(false); setNotice({ text: missing ? "Акт успішно створено" : "Акт успішно оновлено" }); } catch (error) { setNotice({ kind: "error", text: actError(error, "Не вдалося зберегти акт") }); throw error; } };
  const remove = async () => { try { await mutations.remove.mutateAsync(); setDeleting(false); setNotice({ text: "Акт успішно видалено" }); } catch (error) { setDeleting(false); setNotice({ kind: "error", text: actError(error, "Не вдалося видалити акт") }); } };
  const download = async () => { try { const response = await mutations.pdf.mutateAsync(); downloadActPdfResponse(response, invoice.invoice_number); } catch (error) { setNotice({ kind: "error", text: actError(error, "Не вдалося завантажити PDF акта") }); } };
  const preview = async () => { try { const response = await mutations.pdf.mutateAsync(); const type = response?.headers?.["content-type"] || response?.data?.type || ""; if (!(response?.data instanceof Blob) || (!type.includes("pdf") && !type.includes("octet-stream"))) { setNotice({ kind: "error", text: "Не вдалося відкрити попередній перегляд PDF акта" }); return; } setPreviewUrl(URL.createObjectURL(response.data)); } catch (error) { setNotice({ kind: "error", text: actError(error, "Не вдалося відкрити попередній перегляд PDF акта") }); } };
  let content;
  if (query.isPending) content = <BrandLoader label="Перевіряємо акт…" />;
  else if (query.isError && !missing) content = <div className="space-y-3 text-center"><p className="text-danger">{actError(query.error, "Не вдалося завантажити акт")}</p><Button variant="outline" onClick={() => query.refetch()}>Спробувати ще раз</Button></div>;
  else if (missing && !editing) content = archived ? <p className="py-8 text-center text-copy-muted">Акт ще не створено. Для архівного проєкту створення недоступне.</p> : <div className="space-y-4 py-6 text-center"><p className="text-copy-muted">Акт для рахунку {invoice.invoice_number} ще не створено.</p><Button onClick={() => setEditing(true)}>Створити акт</Button></div>;
  else if (editing) content = <InvoiceActForm act={missing ? null : query.data} invoice={invoice} project={project} onSubmit={save} onCancel={() => setEditing(false)} isPending={mutations.create.isPending || mutations.update.isPending} />;
  else content = <InvoiceActDetails act={query.data} invoice={invoice} project={project} readOnly={archived} downloading={mutations.pdf.isPending} onEdit={() => setEditing(true)} onPreview={preview} onDownload={download} onDelete={() => setDeleting(true)} />;
  if (previewUrl) content = <div className="space-y-4"><iframe title={`Попередній перегляд акта ${invoice.invoice_number}`} src={previewUrl} className="h-[70vh] min-h-[500px] w-full rounded-xl border border-outline bg-canvas-soft" /><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => setPreviewUrl(null)}>Повернутися до акта</Button><Button onClick={download} disabled={mutations.pdf.isPending}>Завантажити PDF</Button></div></div>;
  const close = previewUrl ? () => setPreviewUrl(null) : onClose;
  const title = previewUrl ? "Попередній перегляд акта" : editing ? (missing ? "Новий акт виконаних робіт" : "Редагування акта") : "Акт виконаних робіт";
  return <><Modal open title={title} onClose={close} className={previewUrl ? "max-w-6xl" : "max-w-5xl"}><Notice kind={notice?.kind}>{notice?.text}</Notice><div className={notice ? "mt-4" : ""}>{content}</div></Modal><DeleteInvoiceActDialog open={deleting} isPending={mutations.remove.isPending} onConfirm={remove} onClose={() => setDeleting(false)} /></>;
}

function actError(error, fallback) { if (error?.status === 409) return "Акт уже існує або операція суперечить його поточному стану"; if (error?.status === 422) return "Перевірте правильність заповнення даних акта"; return errorMessage(error, fallback); }
