import { describe, expect, it } from "vitest";
import { groupPermissions, permissionLabel } from "./permissions";

describe("українські назви прав доступу", () => {
  it("перекладає відомі коди без технічних назв", () => {
    expect(permissionLabel("events.view")).toBe("Події: Перегляд");
    expect(permissionLabel("projects.view")).toBe("Проєкти: Перегляд");
    expect(permissionLabel("tasks.track_time")).toBe("Завдання: Облік часу");
  });

  it("не показує невідомий backend-код користувачу", () => {
    expect(permissionLabel("new_module.special_action")).toBe("Додаткове право доступу");
    const groups = groupPermissions(["new_module.special_action"]);
    expect(groups.new_module.label).toBe("Інші права");
    expect(groups.new_module.permissions[0].label).toBe("Додаткове право доступу");
  });

  it("надає перевагу українській назві з backend registry", () => {
    expect(permissionLabel({ code: "events.view", name: "Перегляд подій" })).toBe("Перегляд подій");
  });
});
