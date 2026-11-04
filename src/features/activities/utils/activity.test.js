import { describe, expect, it } from "vitest";
import { currentMonthRange, dayRange } from "@/features/activities/utils/activity";

describe("activity date filters", () => {
  it("filters by the activity's started_at calendar day", () => {
    const range = dayRange("2026-11-04");
    expect(new Date(range.started_from).getTime()).toBeLessThan(new Date(range.started_to).getTime());
    expect(range).toHaveProperty("started_from");
    expect(range).not.toHaveProperty("created_from");
  });
  it("builds the full local calendar month", () => { expect(currentMonthRange(new Date(2026, 10, 4))).toEqual({ date_from: "2026-11-01", date_to: "2026-11-30" }); });
});
