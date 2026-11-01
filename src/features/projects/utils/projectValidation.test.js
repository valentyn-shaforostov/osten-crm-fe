import { describe, expect, it } from "vitest";
import { projectPayload, projectSchema } from "@/features/projects/utils/projectValidation";

const valid = { name: "Судовий супровід", client_id: "c1", initiator_id: "u1", manager_id: "u2", practice_id: "", stage_id: "", start_date: "2026-10-30", end_date: "", description: "", is_billable: true, status: "new" };
describe("project validation", () => {
  it("requires the project, client, initiator, manager and start date", () => { expect(projectSchema.safeParse(valid).success).toBe(true); expect(projectSchema.safeParse({ ...valid, client_id: "" }).success).toBe(false); expect(projectSchema.safeParse({ ...valid, manager_id: "" }).success).toBe(false); });
  it("rejects an end date before the start date", () => { const result = projectSchema.safeParse({ ...valid, end_date: "2026-10-29" }); expect(result.success).toBe(false); expect(result.error.issues[0].path).toEqual(["end_date"]); });
  it("converts empty optional values to null", () => { expect(projectPayload(valid)).toMatchObject({ practice_id: null, stage_id: null, end_date: null, description: null }); });
});
