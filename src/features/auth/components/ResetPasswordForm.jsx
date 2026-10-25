import { resetPassword } from "@/features/auth/api/auth.api";
import { SetPasswordForm } from "@/features/auth/components/SetPasswordForm";

export function ResetPasswordForm({ token, onSuccess }) {
  return (
    <SetPasswordForm
      mutationFn={(newPassword) => resetPassword({ token, new_password: newPassword })}
      submitLabel="Встановити новий пароль"
      invalidMessage="Посилання недійсне або строк його дії минув. Запросіть відновлення пароля ще раз."
      onSuccess={onSuccess}
    />
  );
}
