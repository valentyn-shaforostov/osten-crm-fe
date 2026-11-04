import { describe, expect, it } from "vitest";
import { formatDecimalHoursFromSeconds, secondsToDecimalHours } from "@/features/tasks/utils/time";

describe("decimal time display", () => {
  it.each([[0, 0], [1, 0.02], [15, 0.25], [20, 0.34], [30, 0.5], [40, 0.67], [45, 0.75], [50, 0.84], [60, 1], [61, 1.02], [90, 1.5], [100, 1.67], [120, 2], [130, 2.17], [135, 2.25]])("rounds %i minutes upward", (minutes, expected) => {
    expect(secondsToDecimalHours(minutes * 60)).toBe(expected);
  });

  it("uses exact seconds and rejects invalid durations", () => {
    expect(secondsToDecimalHours(36)).toBe(0.01);
    expect(secondsToDecimalHours(37)).toBe(0.02);
    expect(secondsToDecimalHours(-1)).toBeNull();
    expect(secondsToDecimalHours(NaN)).toBeNull();
    expect(secondsToDecimalHours(1.5)).toBeNull();
  });

  it("formats Ukrainian decimals with two digits", () => {
    expect(formatDecimalHoursFromSeconds(30 * 60)).toBe("0,50");
    expect(formatDecimalHoursFromSeconds(60 * 60)).toBe("1,00");
  });

  it("sums source durations before rounding", () => {
    const entries = [20, 20, 20].map((minutes) => minutes * 60);
    expect(formatDecimalHoursFromSeconds(entries.reduce((sum, value) => sum + value, 0))).toBe("1,00");
    expect(entries.map(formatDecimalHoursFromSeconds)).toEqual(["0,34", "0,34", "0,34"]);
  });
});
