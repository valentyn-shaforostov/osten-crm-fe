import { describe, expect, it } from "vitest";
import { clientPayload, clientSchema, closeUkrainianOperatorCode, contactSchema, DEFAULT_PHONE_PREFIX, emptyToNull } from "@/features/clients/utils/clientValidation";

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

  it("accepts phone strings up to the backend length limit", () => {
    const base = { ...optionalDetails, client_type: "individual", name: "Клієнт", email: "", responsible_user_id: "", notes: "" };
    expect(clientSchema.parse({ ...base, phone: "+38 (067) 123-45-67" }).phone).toBe("+38 (067) 123-45-67");
    expect(clientSchema.safeParse({ ...base, phone: "+48 123 456 789" }).success).toBe(true);
    expect(clientSchema.safeParse({ ...base, phone: "+38 abc" }).success).toBe(true);
    expect(clientSchema.safeParse({ ...base, phone: "0".repeat(51) }).success).toBe(false);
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

describe("client payload", () => {
  const empty = { client_type: "individual", name: "Тестовий клієнт", tax_code: "", signatory: "",
    signatory_position: "", signatory_authority: "", email: "", phone: "", responsible_user_id: "", notes: "" };

  it.each(["individual", "sole_proprietor", "legal_entity"])("creates %s with only two fields", (client_type) => {
    expect(clientPayload(clientSchema.parse({ ...empty, client_type }))).toEqual({ client_type, name: empty.name });
  });

  it("patches only changes, preserving leading zeroes and representing clears", () => {
    const values = clientSchema.parse({ ...empty, website: "", tax_code: "0012345678", tags: "" });
    expect(clientPayload(values, { name: values.name }, { website: true, tax_code: true, tags: true, responsible_user_id: true }))
      .toEqual({ website: null, tax_code: "0012345678", tags: [], responsible_user_id: null });
  });

  it("keeps date-only values and clears birth date when changing to a legal entity", () => {
    const input = clientSchema.parse({ ...empty, birth_date: "2000-01-01", tags: "Тест\nПартнер\nТест", website: "https://example.org" });
    expect(clientPayload(input)).toMatchObject({ birth_date: "2000-01-01", tags: ["Тест", "Партнер"], website: "https://example.org" });
    expect(clientPayload({ ...input, client_type: "legal_entity" }, { birth_date: input.birth_date }, { client_type: true }))
      .toEqual({ client_type: "legal_entity", birth_date: null });
    expect(clientSchema.safeParse({ ...empty, website: "javascript:alert(1)" }).success).toBe(false);
  });
});
