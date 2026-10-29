import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { changePassword } from "@/features/auth/api/auth.api";
import { passwordSchema } from "@/features/auth/utils/passwordValidation";
import { passwordReasonMessage } from "@/features/auth/utils/passwordErrors";

const schema = z.object({
  current_password: z.string().min(1, "Введіть поточний пароль"),
  new_password: passwordSchema,
  password_confirmation: z.string().min(1, "Підтвердьте новий пароль"),
}).superRefine((data, context) => {
  if (data.new_password !== data.password_confirmation) {
    context.addIssue({ code: "custom", path: ["password_confirmation"], message: "Паролі не збігаються" });
  }
});

function errorMessage(error) {
  const passwordMessage = passwordReasonMessage(error);
  if (passwordMessage) return passwordMessage;
  if (error?.status === 400 || error?.status === 403) return "Поточний пароль вказано неправильно";
  if (error?.status === 422) return "Перевірте правильність введених даних";
  return "Не вдалося змінити пароль. Спробуйте пізніше";
}

export function ChangePasswordForm() {
  const [success, setSuccess] = useState(false);
  const mutation = useMutation({ mutationFn: changePassword });
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { current_password: "", new_password: "", password_confirmation: "" },
  });

  async function submit(values) {
    setSuccess(false);
    try {
      await mutation.mutateAsync({ current_password: values.current_password, new_password: values.new_password });
      reset();
      setSuccess(true);
    } catch (error) {
      Object.entries(error.fieldErrors || {}).forEach(([field, message]) => {
        if (field in values) setError(field, { type: "server", message });
      });
    }
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit(submit)} noValidate>
      {success && <div role="status" className="flex items-center gap-2 rounded-lg border border-lime-dark/30 bg-lime-soft px-3 py-2 text-xs font-semibold text-ink"><CheckCircle2 className="size-3.5" />Пароль успішно змінено</div>}
      {mutation.error && <div role="alert" className="rounded-lg border border-danger/20 bg-danger/8 px-3 py-2 text-xs text-danger">{errorMessage(mutation.error)}</div>}
      <PasswordField compact id="current-password" label="Поточний пароль" error={errors.current_password} inputProps={{ autoComplete: "current-password", ...register("current_password") }} />
      <PasswordField compact id="new-password" label="Новий пароль" error={errors.new_password} inputProps={register("new_password")} />
      <p className="-mt-1 text-[11px] leading-4 text-copy-muted">Від 12 до 128 символів. Можна використовувати пробіли.</p>
      <PasswordField compact id="new-password-confirmation" label="Підтвердження нового пароля" error={errors.password_confirmation} inputProps={register("password_confirmation")} />
      <Button size="sm" type="submit" disabled={mutation.isPending} className="rounded-full bg-lime font-extrabold text-ink shadow-none hover:bg-lime-dark">
        {mutation.isPending && <LoaderCircle className="size-4 animate-spin" />}Змінити пароль
      </Button>
    </form>
  );
}
