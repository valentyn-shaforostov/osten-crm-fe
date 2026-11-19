import { z } from "zod";
import { clientTaxCodeLength } from "@/features/clients/constants/clientTypes";

const optionalEmail = z.string().trim().refine((value) => !value || z.email().safeParse(value).success, "Вкажіть коректний email");
const optionalTrimmed = (max, message = `Не більше ${max} символів`) => z.string().trim().max(max, message);
export const DEFAULT_PHONE_PREFIX = "+38 (0";

export function closeUkrainianOperatorCode(value, isDeleting = false) {
  if (isDeleting) return value;
  return /^\+38 \(0\d{2}$/.test(value) ? `${value}) ` : value;
}

export const optionalPhone = z.string()
  .trim()
  .max(50, "Не більше 50 символів")
  .transform((value) => value === DEFAULT_PHONE_PREFIX ? "" : value)
  .refine((value) => !value || /^\+?[0-9\s().-]+$/.test(value), "Використовуйте лише цифри, +, пробіли, дужки або дефіси")
  .refine((value) => {
    if (!value) return true;
    const digitCount = value.replace(/\D/g, "").length;
    return digitCount >= 7 && digitCount <= 15;
  }, "Телефон має містити від 7 до 15 цифр");

export const clientSchema = z.object({
  client_type: z.enum(["individual", "sole_proprietor", "legal_entity"], { error: "Оберіть тип клієнта" }),
  name: z.string().trim().min(1, "Вкажіть ПІБ або найменування").max(255, "Не більше 255 символів"),
  tax_code: z.string().trim().refine((value) => !value || /^[0-9]+$/.test(value), "Код має містити лише цифри"),
  signatory: optionalTrimmed(255),
  signatory_position: optionalTrimmed(255),
  signatory_authority: optionalTrimmed(1000, "Не більше 1000 символів"),
  email: optionalEmail,
  phone: optionalPhone,
  responsible_user_id: z.string(),
  notes: z.string().max(10000, "Нотатка занадто довга"),
}).superRefine((data, context) => {
  if (!data.tax_code) return;
  const expectedLength = clientTaxCodeLength(data.client_type);
  if (data.tax_code.length !== expectedLength) context.addIssue({
    code: "custom",
    path: ["tax_code"],
    message: data.client_type === "legal_entity" ? "Код ЄДРПОУ має містити 8 цифр" : "РНОКПП має містити 10 цифр",
  });
});

export const contactSchema = z.object({
  full_name: z.string().trim().min(1, "Вкажіть ПІБ").max(255, "Не більше 255 символів"),
  position: z.string().trim().max(255, "Не більше 255 символів"),
  email: optionalEmail,
  phone: optionalPhone,
  notes: z.string().max(5000, "Примітка занадто довга"),
  is_primary: z.boolean(),
});

export function emptyToNull(values) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, typeof value === "string" && !value.trim() ? null : value]));
}
