import { describe, expect, it } from "vitest";
import { localDateTimePayload, toLocalDateTime } from "@/features/events/utils/eventLabels";

describe("event local date and time", () => {
  it.each(["2026-01-15T10:30", "2026-07-15T10:30"])('preserves the employee selected wall time for "%s"', (localValue) => {
    expect(toLocalDateTime(localDateTimePayload(localValue))).toBe(localValue);
  });

  it("keeps an unknown end time empty", () => {
    expect(localDateTimePayload("")).toBeNull();
  });
});
