import { describe, expect, it } from "vitest";
import { taskPayload, taskSchema } from "@/features/tasks/utils/taskValidation";
import { commonValues } from "@/features/work/fields";

const valid = {
  ...commonValues(),
  title: "Підготувати позов",
  assignee_id: "",
  start_date: "2026-01-20",
  end_date: "2026-01-20",
  due_at: "",
  priority: "medium",
  duration: "25:30",
};

describe("task validation", () => {
  it("requires a title and accepts a same-day task without an assignee", () => {
    expect(taskSchema.safeParse({ ...valid, title: "" }).success).toBe(false);
    expect(taskSchema.safeParse(valid).success).toBe(true);
    expect(taskPayload(valid)).toMatchObject({ assignee_id: null, start_date: "2026-01-20", end_date: "2026-01-20" });
  });

  it("sends integer minutes and preserves the ordered checklist", () => {
    expect(taskPayload(valid, [{ title: " Перший " }])).toMatchObject({ planned_minutes: 1530, checklist: [{ title: "Перший", sort_order: 0 }] });
  });

  it("distinguishes omitted, cleared and zero values in PATCH", () => {
    expect(taskPayload(valid, [], { title: true })).toEqual({ title: valid.title });
    expect(taskPayload({ ...valid, duration: "" }, [], { duration: true })).toEqual({ planned_minutes: null });
    expect(taskPayload({ ...valid, duration: "00:00" }, [], { duration: true })).toEqual({ planned_minutes: 0 });
    expect(taskPayload(valid, [], { assignee_id: true, tags: true })).toEqual({ assignee_id: null, tags: [] });
  });
});
