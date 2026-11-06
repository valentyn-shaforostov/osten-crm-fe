import { describe, expect, it } from "vitest";
import { mapCalendarItems } from "@/features/calendar/utils/calendarMapper";

describe("calendar mapper", () => {
  it("uses typed calendar ids, preserves deadlines, and removes duplicates", () => {
    const result = mapCalendarItems([
      { id: "same", entity_type: "task", due_at: "2026-11-12", is_deadline: true },
      { id: "same", entity_type: "event", starts_at: "2026-11-12T08:00:00Z" },
      { id: "same", entity_type: "task", due_at: "2026-11-12", is_deadline: true },
    ]);
    expect(result.map((item) => item.calendar_id)).toEqual(["task:same", "event:same"]);
    expect(result[0]).toMatchObject({ is_deadline: true, time: "" });
  });
});
