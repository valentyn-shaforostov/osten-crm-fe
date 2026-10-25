import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { AuthPageCard } from "@/features/auth/components/AuthPageCard";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";
import { useOneTimeToken } from "@/features/auth/hooks/useOneTimeToken";

export function ResetPasswordPage() {
  const token = useOneTimeToken();
  const [success, setSuccess] = useState(false);

  return (
    <AuthPageCard eyebrow="Відновлення доступу" title="Новий пароль" description="Встановіть новий пароль для свого облікового запису.">
      {!token ? (
        <div className="space-y-4"><div role="alert" className="rounded-xl border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger">Посилання для відновлення пароля недійсне.</div><Link className="block text-center text-sm font-bold text-ink underline" to="/forgot-password">Запросити нове посилання</Link></div>
      ) : success ? (
        <div className="space-y-5 text-center"><CheckCircle2 className="mx-auto size-10 text-[#5f7f35]" /><p className="font-bold text-ink">Пароль успішно змінено</p><Link className="inline-flex h-11 items-center rounded-full bg-lime px-5 text-sm font-extrabold text-ink hover:bg-lime-dark" to="/login">Перейти до входу</Link></div>
      ) : <ResetPasswordForm token={token} onSuccess={() => setSuccess(true)} />}
    </AuthPageCard>
  );
}
