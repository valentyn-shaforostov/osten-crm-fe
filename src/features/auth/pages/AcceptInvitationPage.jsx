import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { AcceptInvitationForm } from "@/features/auth/components/AcceptInvitationForm";
import { AuthPageCard } from "@/features/auth/components/AuthPageCard";
import { useOneTimeToken } from "@/features/auth/hooks/useOneTimeToken";

export function AcceptInvitationPage() {
  const token = useOneTimeToken();
  const [success, setSuccess] = useState(false);

  return (
    <AuthPageCard eyebrow="Запрошення до CRM" title="Активація облікового запису" description="Створіть пароль, щоб завершити активацію.">
      {!token ? (
        <div role="alert" className="rounded-xl border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger">Посилання-запрошення недійсне. Зверніться до адміністратора.</div>
      ) : success ? (
        <div className="space-y-5 text-center"><CheckCircle2 className="mx-auto size-10 text-[#5f7f35]" /><p className="font-bold text-ink">Обліковий запис активовано</p><Link className="inline-flex h-11 items-center rounded-full bg-lime px-5 text-sm font-extrabold text-ink hover:bg-lime-dark" to="/login">Перейти до входу</Link></div>
      ) : <AcceptInvitationForm token={token} onSuccess={() => setSuccess(true)} />}
    </AuthPageCard>
  );
}
