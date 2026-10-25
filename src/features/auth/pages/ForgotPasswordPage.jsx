import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { AuthPageCard } from "@/features/auth/components/AuthPageCard";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";

export function ForgotPasswordPage() {
  return (
    <AuthPageCard eyebrow="Відновлення доступу" title="Забули пароль?" description="Введіть робочу електронну адресу, щоб отримати інструкції.">
      <ForgotPasswordForm />
      <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-bold text-copy-muted hover:text-ink"><ArrowLeft className="size-4" />Повернутися до входу</Link>
    </AuthPageCard>
  );
}
