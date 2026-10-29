import { describe, expect, it } from "vitest";
import { clientSchema, closeUkrainianOperatorCode, contactSchema, DEFAULT_PHONE_PREFIX, emptyToNull } from "@/features/clients/utils/clientValidation";

describe("client validation", () => {
  it("requires a backend client type code and name", () => {
    expect(clientSchema.safeParse({ client_type: "", name: "", email: "", phone: "", responsible_user_id: "", notes: "" }).success).toBe(false);
    expect(clientSchema.safeParse({ client_type: "legal_entity", name: "ТОВ Приклад", email: "office@example.com", phone: "", responsible_user_id: "", notes: "" }).success).toBe(true);
  });

  it("validates contacts and keeps the primary flag", () => {
    const result = contactSchema.parse({ full_name: "Олена", position: "Юрист", email: "", phone: "", notes: "", is_primary: true });
    expect(result.is_primary).toBe(true);
  });

  it("converts optional empty strings to null for API payloads", () => {
    expect(emptyToNull({ email: " ", name: "Клієнт", is_primary: false })).toEqual({ email: null, name: "Клієнт", is_primary: false });
  });

  it("validates Ukrainian and alternative international phone formats", () => {
    const base = { client_type: "individual", name: "Клієнт", email: "", responsible_user_id: "", notes: "" };
    expect(clientSchema.parse({ ...base, phone: "+38 (067) 123-45-67" }).phone).toBe("+38 (067) 123-45-67");
    expect(clientSchema.safeParse({ ...base, phone: "+48 123 456 789" }).success).toBe(true);
    expect(clientSchema.safeParse({ ...base, phone: "+38 abc" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, phone: "+380" }).success).toBe(false);
  });

  it("treats the untouched default prefix as an empty optional phone", () => {
    const result = clientSchema.parse({ client_type: "individual", name: "Клієнт", email: "", phone: DEFAULT_PHONE_PREFIX, responsible_user_id: "", notes: "" });
    expect(emptyToNull(result).phone).toBeNull();
  });

  it("closes the Ukrainian operator code without blocking deletion", () => {
    expect(closeUkrainianOperatorCode("+38 (067")).toBe("+38 (067) ");
    expect(closeUkrainianOperatorCode("+38 (067", true)).toBe("+38 (067");
    expect(closeUkrainianOperatorCode("+48 123")).toBe("+48 123");
  });
});
