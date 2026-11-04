import { describe, expect, it } from "vitest";
import { formatDuration } from "@/features/tasks/utils/taskLabels";

describe("formatDuration", () => {
  it.each([[30, "30 хв"], [60, "1 год"], [90, "1 год 30 хв"], [125, "2 год 5 хв"], [0, "0 хв"]])("formats %i minutes", (minutes, expected) => expect(formatDuration(minutes)).toBe(expected));
});
