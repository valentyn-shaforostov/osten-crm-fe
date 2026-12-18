import { describe, expect, it } from "vitest";
import { projectPayload, projectSchema } from "@/features/projects/utils/projectValidation";

const valid = { name: "Судовий супровід", client_id: "c1", initiator_id: "u1", manager_id: "u2", practice_id: "", stage_id: "", start_date: "2026-10-30", end_date: "", description: "", is_billable: true, status: "new" };
describe("project validation", () => {
  it("requires only the name and accepts empty assignments and dates", () => {
    expect(projectSchema.safeParse({ name: valid.name }).success).toBe(true);
    expect(projectSchema.safeParse({ ...valid, client_id: "", manager_id: "", initiator_id: "", start_date: "" }).success).toBe(true);
    expect(projectSchema.safeParse({ name: " " }).success).toBe(false);
  });
  it("sends only changed values and explicit clears in a PATCH", () => {
    const original = { ...valid, practice_id: "p", tag_ids: ["t"], stage_id: "s" };
    expect(projectPayload({ ...original, client_id: "", start_date: "", manager_id: "", tag_ids: [], status: "completed" }, original)).toEqual({
      client_id: null, start_date: null, manager_id: null, tag_ids: [],
    });
  });
  it("validates optional calendar dates", () => {
    expect(projectSchema.safeParse({ name: valid.name, start_date: "2026-02-30" }).success).toBe(false);
  });
  it("rejects an end date before the start date", () => { const result = projectSchema.safeParse({ ...valid, end_date: "2026-10-29" }); expect(result.success).toBe(false); expect(result.error.issues[0].path).toEqual(["end_date"]); });
  it("converts empty optional values to null", () => { expect(projectPayload(valid)).toMatchObject({ practice_id: null, stage_id: null, end_date: null, description: null }); });
});
