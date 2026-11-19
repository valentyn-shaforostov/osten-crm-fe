import { describe, expect, it } from "vitest";
import { attributionErrors } from "./agencyAttribution";
const agencies = [{ id: "a", is_active: true }, { id: "b", is_active: false }];
const rule = { agency_id: "a", field: "utm_source", operator: "equals", pattern: "value", priority: 0, is_active: true };
const validate = (rules, fallback_agency_id = "a") => attributionErrors({ fallback_agency_id, rules }, agencies);
describe("attribution validation", () => {
  it("requires active fallback and permits inactive agencies only for disabled rules", () => {
    expect(validate([], "b")).toHaveProperty("fallback_agency_id");
    expect(validate([{ ...rule, agency_id: "b", is_active: false }])).toEqual({});
    expect(validate([{ ...rule, agency_id: "b" }])).toHaveProperty("0");
  });
  it("checks integer priorities, patterns and the rule limit", () => {
    for (const priority of ["", " ", -1, 1.5]) expect(validate([{ ...rule, priority }])).toHaveProperty("0");
    for (const pattern of [" ", "x".repeat(256)]) expect(validate([{ ...rule, pattern }])).toHaveProperty("0");
    expect(validate(Array.from({ length: 201 }, (_, priority) => ({ ...rule, priority })))).toHaveProperty("rules");
    expect(validate([{ ...rule, pattern: "x".repeat(255) }])).toEqual({});
  });
});
