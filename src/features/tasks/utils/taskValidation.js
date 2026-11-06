import { z } from "zod";
import { crmDateTimePayload } from "@/features/calendar/utils/calendarDates";

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Вкажіть назву завдання"),
  description: z.string().optional(), project_id: z.string().optional(),
  assignee_id: z.string().min(1, "Оберіть виконавця"),
  due_at: z.string().optional(), priority: z.enum(["low", "medium", "high", "urgent"]),
  planned_hours: z.coerce.number().int().min(0, "Години не можуть бути від’ємними"),
  planned_minutes: z.coerce.number().int().min(0).max(59, "Вкажіть від 0 до 59 хвилин"),
});

export function taskPayload(values, checklist = []) {
  return {
    title: values.title.trim(), description: values.description?.trim() || null,
    project_id: values.project_id || null, assignee_id: values.assignee_id,
    due_at: values.due_at ? crmDateTimePayload(values.due_at) : null, priority: values.priority,
    planned_minutes: Number(values.planned_hours) * 60 + Number(values.planned_minutes),
    ...(checklist.length ? { checklist: checklist.map((item, sort_order) => ({ title: item.title.trim(), sort_order })) } : {}),
  };
}
