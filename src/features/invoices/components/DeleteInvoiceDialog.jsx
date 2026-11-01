import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { decimalToMinor } from "@/features/invoices/utils/money";

export function DeleteInvoiceDialog({ invoice, isPending, onConfirm, onClose }) { const paid = decimalToMinor(invoice?.paid_amount || "0") > 0n; const description = `Ви впевнені, що хочете видалити рахунок? Він буде виключений із фінансових підсумків проєкту, але інформація про видалення збережеться в історії.${paid ? " Рахунок містить інформацію про оплату. Видалення вплине на фінансові показники проєкту." : ""}`; return <ConfirmDialog open={Boolean(invoice)} title="Видалити рахунок?" description={description} confirmLabel="Видалити рахунок" danger isPending={isPending} onConfirm={onConfirm} onClose={onClose} />; }
