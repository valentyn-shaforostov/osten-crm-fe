import { semanticStatusStyle } from "@/lib/status";
export const PAYMENT_STATUSES = { unpaid: "Не оплачено", partially_paid: "Частково оплачено", paid: "Оплачено" };
export const PAYMENT_STATUS_OPTIONS = Object.entries(PAYMENT_STATUSES).map(([value, label]) => ({ value, label }));
export const CURRENCIES = ["UAH", "USD", "EUR"];

export function paymentStatusClass(status) { return semanticStatusStyle(status); }
