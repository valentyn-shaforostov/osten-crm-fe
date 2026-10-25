import { KeyRound, MonitorSmartphone } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";
import { SessionList } from "@/features/auth/components/SessionList";

export function SecuritySettingsPage() {
  return (
    <section className="max-w-4xl space-y-6">
      <div><div className="flex items-center gap-2.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-copy-muted"><span className="h-px w-6 bg-lime-dark" />Налаштування</div><h1 className="mt-2 text-[28px] font-bold tracking-[-0.035em] text-ink sm:text-[34px]">Безпека</h1></div>
      <Card>
        <CardHeader className="flex flex-row items-start gap-3 p-5 sm:p-6"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime-soft text-[#5f7f35]"><KeyRound className="size-5" /></span><div><h2 className="font-bold text-ink">Зміна пароля</h2><p className="mt-1 text-sm text-copy-muted">Після зміни пароля інші активні сеанси буде завершено backend-сервісом.</p></div></CardHeader>
        <CardContent className="max-w-xl px-5 pb-6 sm:px-6"><ChangePasswordForm /></CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-start gap-3 p-5 sm:p-6"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime-soft text-[#5f7f35]"><MonitorSmartphone className="size-5" /></span><div><h2 className="font-bold text-ink">Активні сеанси</h2><p className="mt-1 text-sm text-copy-muted">Керуйте власними активними сеансами CRM.</p></div></CardHeader>
        <CardContent className="px-5 pb-6 sm:px-6"><SessionList /></CardContent>
      </Card>
    </section>
  );
}
