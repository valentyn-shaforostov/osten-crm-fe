import { describe, expect, it } from "vitest";
import { groupPermissions, permissionLabel } from "./permissions";

describe("українські назви прав доступу", () => {
  it("перекладає відомі коди без технічних назв", () => {
    expect(permissionLabel("events.view")).toBe("Події: Перегляд");
    expect(permissionLabel("projects.view")).toBe("Проєкти: Перегляд");
    expect(permissionLabel("tasks.track_time")).toBe("Завдання: Облік часу");
  });

  it("показує адміністратору ресурс і точний код нового дозволу", () => {
    expect(permissionLabel("new_module.special_action")).toBe("new_module.special_action");
    const groups = groupPermissions(["new_module.special_action"]);
    expect(groups.new_module.label).toBe("Ресурс «new_module»");
    expect(groups.new_module.permissions[0].label).toBe("new_module.special_action");
  });

  it("відображає різні дозволи фінансів і витрат, імпорту та звітів", () => {
    const groups = groupPermissions([
      { code: "finances.company.view", resource: "finances", action: "company.view" },
      { code: "expenses.project.void", resource: "expenses", action: "project.void" },
      "expense_categories.manage",
      "imports.tasks_events.prepare",
      "imports.tasks_events.execute",
      "reports.time.view_own",
    ]);
    expect(groups.finances.label).toBe("Фінанси");
    expect(groups.expense_categories.label).toBe("Категорії витрат");
    expect(groups.expenses.permissions[0].label).toBe("Анулювання витрат проєктів");
    expect(groups.imports.permissions.map((item) => item.label)).toEqual([
      "Підготовка імпорту завдань і подій",
      "Виконання імпорту завдань і подій",
    ]);
    expect(groups.reports.permissions[0].label).toBe("Перегляд звітів про власний час");
  });

  it("надає перевагу українській назві з backend registry", () => {
    expect(permissionLabel({ code: "events.view", name: "Перегляд подій" })).toBe("Перегляд подій");
  });
});
