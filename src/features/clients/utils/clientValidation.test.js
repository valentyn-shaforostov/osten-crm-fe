import { describe, expect, it } from "vitest";
import { clientSchema, closeUkrainianOperatorCode, contactSchema, DEFAULT_PHONE_PREFIX, emptyToNull } from "@/features/clients/utils/clientValidation";

describe("client validation", () => {
  const optionalDetails = { tax_code: "", signatory: "", signatory_position: "", signatory_authority: "" };

  it("requires a backend client type code and name", () => {
    expect(clientSchema.safeParse({ ...optionalDetails, client_type: "", name: "", email: "", phone: "", responsible_user_id: "", notes: "" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...optionalDetails, client_type: "legal_entity", name: "ТОВ Приклад", email: "office@example.com", phone: "", responsible_user_id: "", notes: "" }).success).toBe(true);
  });

  it("validates ЄДРПОУ for legal entities and РНОКПП for individuals and sole proprietors", () => {
    const base = { ...optionalDetails, name: "Клієнт", email: "", phone: "", responsible_user_id: "", notes: "" };
    expect(clientSchema.parse({ ...base, client_type: "legal_entity", tax_code: " 00112233 " }).tax_code).toBe("00112233");
    expect(clientSchema.safeParse({ ...base, client_type: "legal_entity", tax_code: "0011223344" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, client_type: "individual", tax_code: "0011223344" }).success).toBe(true);
    expect(clientSchema.safeParse({ ...base, client_type: "sole_proprietor", tax_code: "0011223344" }).success).toBe(true);
    expect(clientSchema.safeParse({ ...base, client_type: "individual", tax_code: "00112233" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, client_type: "legal_entity", tax_code: "0011А233" }).success).toBe(false);
  });

  it("trims signatory details and enforces their maximum lengths", () => {
    const base = { ...optionalDetails, client_type: "individual", name: "Клієнт", email: "", phone: "", responsible_user_id: "", notes: "" };
    const parsed = clientSchema.parse({ ...base, signatory: "  Іваненко Іван  ", signatory_position: "  Директор  ", signatory_authority: "  Статуту  " });
    expect(parsed).toMatchObject({ signatory: "Іваненко Іван", signatory_position: "Директор", signatory_authority: "Статуту" });
    expect(clientSchema.safeParse({ ...base, signatory: "а".repeat(256) }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, signatory_position: "а".repeat(256) }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, signatory_authority: "а".repeat(1001) }).success).toBe(false);
  });

  it("validates contacts and keeps the primary flag", () => {
    const result = contactSchema.parse({ full_name: "Олена", position: "Юрист", email: "", phone: "", notes: "", is_primary: true });
    expect(result.is_primary).toBe(true);
  });

  it("converts optional empty strings to null for API payloads", () => {
    expect(emptyToNull({ email: " ", name: "Клієнт", is_primary: false })).toEqual({ email: null, name: "Клієнт", is_primary: false });
  });

  it("validates Ukrainian and alternative international phone formats", () => {
    const base = { ...optionalDetails, client_type: "individual", name: "Клієнт", email: "", responsible_user_id: "", notes: "" };
    expect(clientSchema.parse({ ...base, phone: "+38 (067) 123-45-67" }).phone).toBe("+38 (067) 123-45-67");
    expect(clientSchema.safeParse({ ...base, phone: "+48 123 456 789" }).success).toBe(true);
    expect(clientSchema.safeParse({ ...base, phone: "+38 abc" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, phone: "+380" }).success).toBe(false);
  });

  it("treats the untouched default prefix as an empty optional phone", () => {
    const result = clientSchema.parse({ ...optionalDetails, client_type: "individual", name: "Клієнт", email: "", phone: DEFAULT_PHONE_PREFIX, responsible_user_id: "", notes: "" });
    expect(emptyToNull(result).phone).toBeNull();
  });

  it("closes the Ukrainian operator code without blocking deletion", () => {
    expect(closeUkrainianOperatorCode("+38 (067")).toBe("+38 (067) ");
    expect(closeUkrainianOperatorCode("+38 (067", true)).toBe("+38 (067");
    expect(closeUkrainianOperatorCode("+48 123")).toBe("+48 123");
  });
});
