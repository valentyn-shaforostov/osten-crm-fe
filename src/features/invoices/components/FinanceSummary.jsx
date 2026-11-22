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
export function FinanceSummary({ query }) {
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
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {items.map((item) => {
        const currency = item.currency || "UAH";
        return (
          <Card key={currency} className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">{currency}</h3>
              <span className="text-[11px] text-copy-faint">
                Рахунків:{" "}
                {item.invoice_count ??
                  item.total_count ??
                  query.data?.invoice_count ??
                  0}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2">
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
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-outline pt-2 text-[11px] text-copy-muted">
              <span>
                Оплачено: {item.paid_count ?? query.data?.paid_count ?? 0}
              </span>
              <span>
                Частково:{" "}
                {item.partially_paid_count ??
                  query.data?.partially_paid_count ??
                  0}
              </span>
              <span>
                Не оплачено:{" "}
                {item.unpaid_count ?? query.data?.unpaid_count ?? 0}
              </span>
            </div>
          </Card>
        );
      })}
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
