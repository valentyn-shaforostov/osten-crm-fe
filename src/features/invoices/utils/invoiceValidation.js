import { z } from "zod";
import { decimalToMinor } from "@/features/invoices/utils/money";

const money = (label, allowZero) =>
  z
    .string()
    .trim()
    .min(1, `Вкажіть ${label}`)
    .refine(
      (value) => decimalToMinor(value) !== null,
      "Використовуйте не більше двох знаків після коми",
    )
    .refine(
      (value) => {
        const minor = decimalToMinor(value);
        return minor !== null && (allowZero ? minor >= 0n : minor > 0n);
      },
      allowZero
        ? "Сума не може бути від’ємною"
        : "Сума має бути більшою за нуль",
    );

export const invoiceSchema = z
  .object({
    issue_date: z.string().min(1, "Вкажіть дату виставлення"),
    due_date: z.string(),
    description: z
      .string()
      .trim()
      .min(1, "Вкажіть призначення рахунку")
      .max(1000),
    amount: money("суму", false),
    paid_amount: money("оплачену суму", true),
    currency: z.enum(["UAH", "USD", "EUR"]),
    notes: z.string().max(10000),
  })
  .superRefine((data, context) => {
    if (data.due_date && data.due_date < data.issue_date)
      context.addIssue({
        code: "custom",
        path: ["due_date"],
        message: "Термін оплати не може бути раніше дати виставлення",
      });
    const amount = decimalToMinor(data.amount);
    const paid = decimalToMinor(data.paid_amount);
    if (amount !== null && paid !== null && paid > amount)
      context.addIssue({
        code: "custom",
        path: ["paid_amount"],
        message: "Оплачена сума не може перевищувати загальну",
      });
  });

export function invoicePayload(values) {
  const data = { ...values };
  delete data.paid_amount;
  return {
    ...data,
    amount: values.amount.replace(",", "."),
    due_date: values.due_date || null,
    notes: values.notes.trim() || null,
  };
}
