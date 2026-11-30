import { Check, Loader2, MoreHorizontal, History, Wallet } from "lucide-react";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useFinanceMutation, useUncertainFinanceCreates } from "@/features/finances/hooks/useFinances";
import { reconciliationRequired, normalizeAmount } from "@/features/finances/utils/finance";
import { getInvoice } from "../api/invoices.api";
import { Button } from "@/components/ui/button";
import { OperationFormDialog } from "@/features/finances/components/OperationDialogs";

const locks = new Set();
export function kyivDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
export function canQuickPay(invoice) {
  return !reconciliationRequired(invoice) && invoice.payment_status !== "paid" && invoice.outstanding_amount != null && Number(invoice.outstanding_amount) > 0 && Boolean(invoice.currency);
}
export function QuickInvoicePayment({ invoice, onHistory, readOnly = false, mode = "all" }) {
  const { hasPermission, user } = useAuth();
  const client = useQueryClient();
  const mutation = useFinanceMutation();
  const uncertain = useUncertainFinanceCreates("payments");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [partial, setPartial] = useState(false);
  const menuRef = useRef(null);
  const [menuPosition, setMenuPosition] = useState({});
  const closeMenu = () => menuRef.current?.hidePopover();
  const allowed = hasPermission("payments.create") && !readOnly;
  const refresh = () => Promise.all(["invoices", "finances", "reports", "projects", "dashboard"].map(root => client.invalidateQueries({ queryKey: [root] })));
  const pay = async () => {
    const lock = `${user?.id}:${invoice.id}`;
    if (locks.has(lock) || busy) return;
    locks.add(lock);
    setBusy(true);
    setMessage("");
    try {
      let variables = uncertain.find(item => item.payload.invoice_id === invoice.id);
      if (!variables) {
        const fresh = await getInvoice(invoice.project?.id || invoice.project_id, invoice.id);
        if (!canQuickPay(fresh)) {
          await refresh();
          setMessage("Дані рахунку змінилися. Оновіть інформацію та повторіть дію");
          return;
        }
        variables = { kind: "payments", action: "create", key: crypto.randomUUID(), payload: { invoice_id: invoice.id, amount: normalizeAmount(fresh.outstanding_amount), currency: fresh.currency, payment_date: kyivDate() } };
      }
      await mutation.mutateAsync(variables);
      setMessage("Рахунок позначено як оплачений");
    } catch (error) {
      if (error.status === 409) await refresh();
      setMessage(error.status === 403 ? "Недостатньо прав для підтвердження оплати" : error.status === 409 ? "Дані рахунку змінилися. Оновіть інформацію та повторіть дію" : !error.status || error.status >= 500 ? "Не вдалося підтвердити результат операції. Перевірте стан рахунку перед повторною спробою" : error.message || "Не вдалося підтвердити оплату");
    } finally {
      locks.delete(lock);
      setBusy(false);
    }
  };
  return <div className="flex items-center gap-0.5">
    {mode !== "menu" && allowed && canQuickPay(invoice) && <Button size="sm" variant="outline" disabled={busy} onClick={pay}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Оплачено</Button>}
    {mode !== "payment" && (allowed && canQuickPay(invoice) || hasPermission("payments.view")) && <>
      <Button className="order-first size-8 rounded-full bg-canvas-soft text-copy-muted hover:text-copy" size="icon" variant="ghost" aria-label="Додаткові дії рахунку" aria-haspopup="menu" onClick={(event) => {
        const menu = menuRef.current;
        if (menu.matches(":popover-open")) {
          closeMenu();
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const viewport = window.visualViewport;
        const viewportTop = viewport?.offsetTop ?? 0;
        const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
        const viewportLeft = viewport?.offsetLeft ?? 0;
        const viewportWidth = viewport?.width ?? window.innerWidth;
        const width = Math.min(264, viewportWidth - 16);
        menu.showPopover();
        const above = rect.top - viewportTop - 16;
        const below = viewportBottom - rect.bottom - 16;
        const showAbove = below < menu.scrollHeight && above > below;
        const maxHeight = Math.max(44, showAbove ? above : below);
        const menuHeight = Math.min(maxHeight, menu.scrollHeight);
        const top = showAbove ? rect.top - 8 - menuHeight : rect.bottom + 8;
        setMenuPosition({
          position: "fixed", margin: 0, width, maxHeight,
          left: Math.max(viewportLeft + 8, Math.min(rect.right - width, viewportLeft + viewportWidth - width - 8)),
          top: Math.max(viewportTop + 8, Math.min(top, viewportBottom - menuHeight - 8)),
        });
      }}><MoreHorizontal className="size-4" /></Button>
      <div ref={menuRef} popover="auto" role="menu" aria-label="Дії з рахунком" style={menuPosition} className="w-66 overflow-y-auto overscroll-contain rounded-xl border border-outline bg-surface p-1.5 text-copy shadow-xl">
        {allowed && canQuickPay(invoice) && <button type="button" role="menuitem" className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm hover:bg-canvas-soft focus-visible:bg-canvas-soft focus-visible:outline-none" onClick={() => { closeMenu(); setPartial(true); }}><Wallet className="size-4 shrink-0 text-copy-muted" />Додати часткову оплату</button>}
        {hasPermission("payments.view") && <button type="button" role="menuitem" className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm hover:bg-canvas-soft focus-visible:bg-canvas-soft focus-visible:outline-none" onClick={() => { closeMenu(); onHistory(invoice); }}><History className="size-4 shrink-0 text-copy-muted" />Історія платежів</button>}
      </div>
    </>}
    {message && <p role="status" className="max-w-64 text-xs">{message}</p>}
    {partial && <OperationFormDialog kind="payments" invoice={invoice} onClose={() => setPartial(false)} onSuccess={() => setPartial(false)} />}
  </div>;
}
