import { describe, expect, it } from "vitest";
import { formToSettings, invoiceSettingsSchema, settingsToForm } from "@/features/settings/utils/invoiceSettingsValidation";

describe("invoice settings validation", () => {
  it("allows an empty draft and preserves leading zeroes", () => { const values = settingsToForm({ issuer_code: "00123456" }); expect(invoiceSettingsSchema.safeParse(values).success).toBe(true); expect(formToSettings(values).issuer_code).toBe("00123456"); });
  it("validates email, code and international IBAN", () => { expect(invoiceSettingsSchema.safeParse({ ...settingsToForm(), issuer_email: "wrong", issuer_code: "123", iban_UAH: "UA12" }).success).toBe(false); const valid = invoiceSettingsSchema.parse({ ...settingsToForm(), iban_EUR: "de89 3704 0044 0532 0130 00" }); expect(valid.iban_EUR).toBe("DE89370400440532013000"); });
  it("keeps all currencies and removes empty currency entries", () => { const form = settingsToForm({ iban_by_currency: { UAH: "UA123456789012345", USD: "US123456789012345" }, payment_details: { EUR: "SWIFT ABC" } }); form.iban_UAH = ""; const payload = formToSettings(form); expect(payload.iban_by_currency).toEqual({ USD: "US123456789012345" }); expect(payload.payment_details).toEqual({ EUR: "SWIFT ABC" }); });
});
