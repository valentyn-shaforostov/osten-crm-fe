import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword } from "@/features/auth/api/auth.api";

const schema = z.object({ email: z.string().trim().min(1, "Введіть email").email("Введіть коректний email") });
const genericSuccess = "Якщо обліковий запис із такою електронною адресою існує, ми надішлемо інструкції для відновлення пароля.";

export function ForgotPasswordForm() {
  const mutation = useMutation({ mutationFn: forgotPassword });
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const hidesAccountExistence = mutation.isSuccess || [400, 404].includes(mutation.error?.status);

  if (hidesAccountExistence) return <div role="status" className="rounded-xl border border-lime-dark/30 bg-lime-soft px-4 py-4 text-sm leading-6 text-ink">{genericSuccess}</div>;

  return (
    <form className="space-y-5" onSubmit={handleSubmit(({ email }) => mutation.mutate(email))} noValidate>
      {mutation.error && <div role="alert" className="rounded-xl border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger">{mutation.error.status === 429 ? "Забагато запитів. Спробуйте пізніше" : "Не вдалося надіслати запит. Спробуйте пізніше"}</div>}
      <div className="space-y-2">
        <Label htmlFor="forgot-email">Email</Label>
        <Input id="forgot-email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "forgot-email-error" : undefined} {...register("email")} />
        {errors.email && <p id="forgot-email-error" className="text-sm text-danger">{errors.email.message}</p>}
      </div>
      <Button type="submit" className="h-12 w-full rounded-full bg-lime font-extrabold text-ink shadow-none hover:bg-lime-dark" disabled={mutation.isPending}>
        {mutation.isPending && <LoaderCircle className="size-4 animate-spin" />}Відновити пароль
      </Button>
    </form>
  );
}
