import { z } from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Оберіть дату");
const amountPattern = /^\d+(?:[.,]\d{1,2})?$/;
const amount = z.string().trim().regex(amountPattern, "Вкажіть суму не більше ніж із двома знаками після коми").refine((value) => { if (!amountPattern.test(value)) return true; const [whole, fraction = ""] = value.replace(",", ".").split("."); return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0")) > 0n; }, "Сума має бути більшою за нуль");
export const invoiceActSchema = z.object({ act_date: date, items: z.array(z.object({ service_date: date, description: z.string().trim().min(1, "Введіть опис послуги"), amount })).min(1, "Додайте щонайменше одну послугу") });
export function invoiceActPayload(values) { return { act_date: values.act_date, items: values.items.map((item, sort_order) => ({ service_date: item.service_date, description: item.description.trim(), amount: item.amount.replace(",", "."), sort_order })) }; }
