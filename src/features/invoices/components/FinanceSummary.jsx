import { BrandLoader } from "@/components/common/BrandLoader";
import { Card } from "@/components/ui/card";
import { formatMoney } from "@/features/invoices/utils/money";
import { errorMessage } from "@/lib/api-data";

function rows(summary) {
  const values =
    summary?.currencies ||
    summary?.totals_by_currency ||
    summary?.by_currency ||
    summary?.totals;
  if (Array.isArray(values)) return values;
  if (values && typeof values === "object")
    return Object.entries(values).map(([currency, value]) => ({
      currency,
      ...value,
    }));
  return summary?.currency ? [summary] : [];
}
export function FinanceSummary({ query, compact = false }) {
  if (query.isPending)
    return (
      <BrandLoader label="Завантажуємо фінансові підсумки…" className="py-8" />
    );
  if (query.isError)
    return (
      <Card className="p-5 text-sm text-danger">
        {errorMessage(query.error, "Не вдалося завантажити фінансові підсумки")}
      </Card>
    );
  const items = rows(query.data);
  if (!items.length)
    return (
      <Card className="p-5 text-sm text-copy-muted">
        Фінансові підсумки ще відсутні
      </Card>
    );
  const counts = query.data?.invoice_counts;
  const countsCurrency = items.some((item) => item.currency === "UAH") ? "UAH" : items[0].currency || "UAH";
  return (
    <div className="space-y-2">
      <div className="grid gap-2 lg:grid-cols-3">
        {items.map((item) => {
          const currency = item.currency || "UAH";
          return (
            <Card key={currency} className={compact ? "min-w-0 p-2.5 text-xs" : "p-4"}>
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <h3 className="font-bold">{currency}</h3>
                {counts && currency === countsCurrency && (
                  <span className="text-xs text-copy-muted">
                    Рахунків{items.length > 1 ? " за всіма валютами" : ""}: {counts.total}
                  </span>
                )}
              </div>
              <dl className={compact ? "mt-1.5 flex flex-wrap gap-x-3 gap-y-1" : "mt-3 grid grid-cols-3 gap-2"}>
                <Money
                  label="Виставлено"
                  value={
                    item.total_invoiced ??
                    item.invoiced_amount ??
                    item.total_amount ??
                    item.amount
                  }
                  currency={currency}
                />
                <Money
                  label="Оплачено"
                  value={item.total_paid ?? item.paid_amount}
                  currency={currency}
                />
                <Money
                  label="Заборгованість"
                  value={item.total_outstanding ?? item.outstanding_amount}
                  currency={currency}
                />
              </dl>
              {counts && currency === countsCurrency && (
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 border-t border-outline pt-1 text-xs text-copy-muted">
                  {items.length > 1 && <span className="basis-full">За всіма валютами</span>}
                  <span>Оплачено: {counts.paid}</span>
                  <span>Частково: {counts.partially_paid}</span>
                  <span>Не оплачено: {counts.unpaid}</span>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
function Money({ label, value, currency }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase text-copy-faint">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-bold">
        {value == null
          ? "Немає підтверджених даних"
          : formatMoney(value, currency)}
      </dd>
    </div>
  );
}
