import { describe, expect, it } from "vitest";
import { mapCalendarItems } from "@/features/calendar/utils/calendarMapper";

describe("calendar mapper", () => {
  it("includes date-only tasks and excludes unscheduled events", () => {
    expect(mapCalendarItems([
      { id: "1", entity_type: "task", end_date: "2026-12-16", due_at: null },
      { id: "2", entity_type: "event", starts_at: null },
    ])).toMatchObject([{ calendar_id: "task:1", dateKey: "2026-12-16", time: "" }]);
  });
  it("displays the visible part of an overnight event without changing its timestamps", () => {
    const starts_at = "2026-12-16T21:30:00Z";
    const ends_at = "2026-12-16T23:30:00Z";
    expect(mapCalendarItems([{ id: "1", entity_type: "event", starts_at, ends_at }], {
      from: "2026-12-17", to: "2026-12-17",
    })).toMatchObject([{ id: "1", dateKey: "2026-12-17", time: "00:00", starts_at, ends_at, continuation: true }]);
  });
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
