import { z } from "zod";
import { crmDateTimePayload } from "@/features/calendar/utils/calendarDates";
import { changedFields, commonPayload, commonSchema } from "@/features/work/fields";

export const taskSchema = z.object({
  ...commonSchema,
  description: z.string().max(20000),
  assignee_id: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  due_at: z.string().refine((value) => !value || crmDateTimePayload(value) !== null, "Цей місцевий час відсутній або неоднозначний у Europe/Kyiv"),
  priority: z.enum(["low", "medium", "high", "urgent"]),
}).refine((value) => !value.start_date || !value.end_date || value.start_date <= value.end_date, {
  path: ["end_date"], message: "Дата завершення має бути не раніше дати початку",
});

export function taskPayload(values, checklist = [], dirty) {
  const payload = {
    ...commonPayload(values),
    assignee_id: values.assignee_id || null,
    start_date: values.start_date || null,
    end_date: values.end_date || null,
    due_at: crmDateTimePayload(values.due_at),
    priority: values.priority,
    ...(checklist.length ? { checklist: checklist.map((item, sort_order) => ({ title: item.title.trim(), sort_order })) } : {}),
  };
  return dirty ? changedFields(payload, dirty, { planned_minutes: "duration" }) : payload;
}
