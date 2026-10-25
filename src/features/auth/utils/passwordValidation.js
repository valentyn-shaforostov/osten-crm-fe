import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(1, "Введіть пароль")
  .min(12, "Пароль має містити щонайменше 12 символів")
  .max(128, "Пароль має містити не більше 128 символів");

export function passwordsMatch(data, context) {
  if (data.password !== data.password_confirmation) {
    context.addIssue({
      code: "custom",
      path: ["password_confirmation"],
      message: "Паролі не збігаються",
    });
  }
}
