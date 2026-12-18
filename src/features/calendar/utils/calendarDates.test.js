import { describe, expect, it } from "vitest";
import { crmDateTimePayload, itemDateKey, itemTime, movePeriod, startOfMonthGrid, startOfWeek, visibleRange, zonedDateKey, zonedTime } from "@/features/calendar/utils/calendarDates";

describe("calendar dates", () => {
  it("starts weeks on Monday and requests complete month rows", () => {
    expect(startOfWeek("2026-11-05")).toBe("2026-11-02");
    expect(startOfMonthGrid("2026-11-12")).toBe("2026-10-26");
    expect(visibleRange("month", "2026-11-12")).toEqual({ from: "2026-10-26", to: "2026-12-06" });
  });

  it("navigates periods without ISO UTC date extraction", () => {
    expect(movePeriod("month", "2026-03-31", 1)).toBe("2026-04-30");
    expect(movePeriod("week", "2026-11-05", -1)).toBe("2026-10-29");
  });

  it("formats UTC instants in Europe/Kyiv across DST", () => {
    expect(zonedTime("2026-03-29T00:30:00Z")).toBe("02:30");
    expect(zonedTime("2026-03-29T01:30:00Z")).toBe("04:30");
    expect(zonedDateKey("2026-11-04T22:30:00Z")).toBe("2026-11-05");
    expect(crmDateTimePayload("2026-03-29T04:30")).toBe("2026-03-29T01:30:00.000Z");
    expect(crmDateTimePayload("2026-10-25T04:30")).toBe("2026-10-25T02:30:00.000Z");
  });

  it("rejects gaps and folds and preserves seconds in Kyiv wall time", () => {
    expect(crmDateTimePayload("2026-03-29T03:30")).toBeNull();
    expect(crmDateTimePayload("2026-10-25T03:30")).toBeNull();
    expect(crmDateTimePayload("2026-07-10T23:30:17")).toBe("2026-07-10T20:30:17.000Z");
    expect(crmDateTimePayload("2026-07-11T00:30:17")).toBe("2026-07-10T21:30:17.000Z");
  });

  it("keeps date-only deadlines in the all-day area", () => {
    const task = { entity_type: "task", due_at: "2026-11-12", is_all_day: true };
    expect(itemDateKey(task)).toBe("2026-11-12");
    expect(itemTime(task)).toBe("");
  });
});
