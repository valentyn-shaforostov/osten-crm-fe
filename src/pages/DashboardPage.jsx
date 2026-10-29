import { useAuth } from "@/features/auth/hooks/useAuth";

export function DashboardPage() {
  const { user } = useAuth();
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email;

  return (
    <section>
      <div>
        <div className="flex items-center gap-2.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-copy-muted">
          <span className="h-px w-6 bg-lime-dark" />
          Особистий кабінет
        </div>
        <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[34px]">
          Вітаємо, {fullName}
        </h1>
        <p className="mt-2 text-sm text-copy-muted">{user?.email}</p>
      </div>
    </section>
  );
}
