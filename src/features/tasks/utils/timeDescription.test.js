import { describe, expect, it } from "vitest";
import { timerDescription } from "@/features/tasks/utils/timeDescription";

describe("timerDescription", () => {
  const task = { title: "Підготувати позов" };

  it("prefixes a new activity description with the task title", () => {
    expect(timerDescription(task, "Перевірив документи")).toBe("Підготувати позов. Перевірив документи");
  });

  it("does not duplicate an existing task prefix", () => {
    expect(timerDescription(task, "Підготувати позов. Перевірив документи")).toBe("Підготувати позов. Перевірив документи");
  });
});
