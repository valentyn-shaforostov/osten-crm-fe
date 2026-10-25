import { acceptInvitation } from "@/features/auth/api/auth.api";
import { SetPasswordForm } from "@/features/auth/components/SetPasswordForm";

export function AcceptInvitationForm({ token, onSuccess }) {
  return (
    <SetPasswordForm
      mutationFn={(password) => acceptInvitation({ token, password })}
      submitLabel="Активувати обліковий запис"
      invalidMessage="Запрошення недійсне або строк його дії минув. Зверніться до адміністратора."
      onSuccess={onSuccess}
    />
  );
}
