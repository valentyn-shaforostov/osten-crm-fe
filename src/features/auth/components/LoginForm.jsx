import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Введіть email").email("Введіть коректний email"),
  password: z.string().min(1, "Введіть пароль"),
});

function loginErrorMessage(error) {
  if (error?.status === 401) return "Невірний email або пароль";
  if (error?.status === 429) return "Забагато спроб входу. Спробуйте пізніше";
  if (error?.status === 422) return "Перевірте правильність введених даних";
  if (!error?.status || error?.status >= 500) return "Сервіс тимчасово недоступний. Спробуйте пізніше";
  return "Не вдалося увійти. Спробуйте ще раз";
}

export function LoginForm({ onSubmit, isSubmitting, serverError }) {
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  async function submit(values) {
    try {
      await onSubmit(values);
    } catch (error) {
      Object.entries(error.fieldErrors || {}).forEach(([field, message]) => {
        if (field === "email" || field === "password") setError(field, { type: "server", message });
      });
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(submit)} noValidate>
      {(serverError || errors.root) && (
        <div className="rounded-xl border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger" role="alert">
          {loginErrorMessage(serverError || errors.root)}
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          autoFocus
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          placeholder="employee@example.com"
          {...register("email")}
        />
        {errors.email && <p id="email-error" className="text-sm text-red-600">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Пароль</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            className="pr-11"
            {...register("password")}
          />
          <button
            type="button"
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-copy-faint hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink/30"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Приховати пароль" : "Показати пароль"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.password && <p id="password-error" className="text-sm text-red-600">{errors.password.message}</p>}
      </div>
      <Button type="submit" className="h-12 w-full rounded-full bg-lime font-extrabold text-ink shadow-none hover:bg-lime-dark" disabled={isSubmitting}>
        {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
        {isSubmitting ? "Входимо…" : "Увійти"}
      </Button>
    </form>
  );
}
