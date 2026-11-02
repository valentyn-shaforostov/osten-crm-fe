import { z } from "zod";

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Вкажіть назву проєкту").max(255, "Не більше 255 символів"),
  client_id: z.string().min(1, "Оберіть клієнта"), initiator_id: z.string().min(1, "Оберіть ініціатора"), manager_id: z.string().min(1, "Оберіть керівника"),
  practice_id: z.string(), tag_ids: z.array(z.string().uuid("Некоректний ідентифікатор тегу")).refine((ids) => new Set(ids).size === ids.length, "Теги не мають повторюватися").default([]), stage_id: z.string(), start_date: z.string().min(1, "Вкажіть дату початку"), end_date: z.string(),
  description: z.string().max(20000, "Опис занадто довгий"), is_billable: z.boolean(), status: z.enum(["new", "in_progress", "suspended", "completed"]),
}).superRefine((data, context) => { if (data.end_date && data.start_date && data.end_date < data.start_date) context.addIssue({ code: "custom", path: ["end_date"], message: "Дата завершення не може бути раніше дати початку" }); });

export function projectPayload(values) { return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, typeof value === "string" && !value.trim() ? null : value])); }
