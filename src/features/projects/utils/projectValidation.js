import { z } from "zod";

const optionalDate = z.union([z.literal(""), z.iso.date()], { error: "Вкажіть коректну дату" }).optional();

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Вкажіть назву проєкту").max(255, "Не більше 255 символів"),
  client_id: z.string().optional(), initiator_id: z.string().optional(), manager_id: z.string().optional(),
  practice_id: z.string().optional(), tag_ids: z.array(z.string().uuid("Некоректний ідентифікатор тегу")).refine((ids) => new Set(ids).size === ids.length, "Теги не мають повторюватися").default([]), stage_id: z.string().optional(), start_date: optionalDate, end_date: optionalDate,
  description: z.string().max(20000, "Опис занадто довгий").optional(), is_billable: z.boolean().optional(), status: z.enum(["new", "in_progress", "suspended", "completed"]).optional(),
}).superRefine((data, context) => { if (data.end_date && data.start_date && data.end_date < data.start_date) context.addIssue({ code: "custom", path: ["end_date"], message: "Дата завершення не може бути раніше дати початку" }); });

export function projectPayload(values, defaults) {
  return Object.fromEntries(Object.entries(values)
    .filter(([key, value]) => value !== undefined && (!defaults || (
      key !== "status" && !sameValue(value, defaults[key])
    )))
    .map(([key, value]) => [key, typeof value === "string" && !value.trim() ? null : value]));
}

function sameValue(value, original) {
  return Array.isArray(value) && Array.isArray(original)
    ? value.length === original.length && value.every((item, index) => item === original[index])
    : value === original;
}
