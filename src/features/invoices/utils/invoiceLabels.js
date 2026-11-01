export const PAYMENT_STATUSES = { unpaid: "Не оплачено", partially_paid: "Частково оплачено", paid: "Оплачено" };
export const PAYMENT_STATUS_OPTIONS = Object.entries(PAYMENT_STATUSES).map(([value, label]) => ({ value, label }));
export const CURRENCIES = ["UAH", "USD", "EUR"];

export function paymentStatusClass(status) {
  if (status === "paid") return "bg-lime-soft text-ink";
  if (status === "partially_paid") return "bg-amber-100 text-amber-800";
  return "bg-red-50 text-danger";
}
