import { describe, expect, it } from "vitest";
import { taskPayload, taskSchema } from "@/features/tasks/utils/taskValidation";

const valid = { title: "Підготувати позов", description: "", project_id: "", assignee_id: "7", due_at: "", priority: "medium", planned_hours: 1, planned_minutes: 30 };
describe("task validation", () => {
  it("requires title and assignee", () => { expect(taskSchema.safeParse({ ...valid, title: "" }).success).toBe(false); expect(taskSchema.safeParse({ ...valid, assignee_id: "" }).success).toBe(false); });
  it("sends duration as integer minutes and ordered checklist", () => { expect(taskPayload(valid, [{ title: " Перший " }])).toMatchObject({ planned_minutes: 90, checklist: [{ title: "Перший", sort_order: 0 }] }); });
});
