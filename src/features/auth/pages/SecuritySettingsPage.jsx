import { KeyRound, MonitorSmartphone } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";
import { SessionList } from "@/features/auth/components/SessionList";

export function SecuritySettingsPage() {
  return (
    <section className="space-y-4">
      <h1 className="page-title">Безпека</h1>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(300px,0.8fr)_minmax(420px,1.2fr)]">
        <Card>
          <CardHeader className="flex flex-row items-start gap-2.5 p-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-lime-soft text-[#5f7f35]"><KeyRound className="size-4" /></span><div><h2 className="section-title text-sm  text-ink">Зміна пароля</h2><p className="mt-0.5 text-xs leading-5 text-copy-muted">Після зміни пароля інші активні сеанси буде завершено.</p></div></CardHeader>
          <CardContent className="px-4 pb-4"><ChangePasswordForm /></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-start gap-2.5 p-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-lime-soft text-[#5f7f35]"><MonitorSmartphone className="size-4" /></span><div><h2 className="section-title text-sm  text-ink">Активні сеанси</h2><p className="mt-0.5 text-xs leading-5 text-copy-muted">Керуйте власними активними сеансами CRM.</p></div></CardHeader>
          <CardContent className="px-4 pb-4"><SessionList /></CardContent>
        </Card>
      </div>
    </section>
  );
}
