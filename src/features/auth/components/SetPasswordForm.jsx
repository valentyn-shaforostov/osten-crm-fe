import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { passwordSchema, passwordsMatch } from "@/features/auth/utils/passwordValidation";
import { isInvalidOneTimeToken, passwordReasonMessage } from "@/features/auth/utils/passwordErrors";

const schema = z.object({
  password: passwordSchema,
  password_confirmation: z.string().min(1, "Підтвердьте пароль"),
}).superRefine(passwordsMatch);

function requestError(error, invalidMessage) {
  const passwordMessage = passwordReasonMessage(error);
  if (passwordMessage) return passwordMessage;
  if (isInvalidOneTimeToken(error)) return invalidMessage;
  if (error?.status === 422) return "Перевірте правильність введених даних";
  if (error?.status === 429) return "Забагато запитів. Спробуйте пізніше";
  return "Не вдалося виконати запит. Спробуйте пізніше";
}

export function SetPasswordForm({ mutationFn, submitLabel, invalidMessage, onSuccess }) {
  const mutation = useMutation({ mutationFn, onSuccess });
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: "", password_confirmation: "" },
  });

  async function submit(values) {
    try {
      await mutation.mutateAsync(values.password);
    } catch (error) {
      Object.entries(error.fieldErrors || {}).forEach(([field, message]) => {
        const normalizedField = field === "new_password" ? "password" : field;
        if (normalizedField === "password" || normalizedField === "password_confirmation") {
          setError(normalizedField, { type: "server", message });
        }
      });
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(submit)} noValidate>
      {mutation.error && <div role="alert" className="rounded-xl border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger">{requestError(mutation.error, invalidMessage)}</div>}
      <PasswordField id="password" label="Новий пароль" error={errors.password} inputProps={register("password")} />
      <p className="-mt-2 text-xs leading-5 text-copy-muted">Від 12 до 128 символів. Можна використовувати пробіли.</p>
      <PasswordField id="password-confirmation" label="Підтвердження пароля" error={errors.password_confirmation} inputProps={register("password_confirmation")} />
      <Button type="submit" className="h-12 w-full rounded-full bg-lime font-extrabold text-ink shadow-none hover:bg-lime-dark" disabled={mutation.isPending}>
        {mutation.isPending && <LoaderCircle className="size-4 animate-spin" />}{submitLabel}
      </Button>
    </form>
  );
}
