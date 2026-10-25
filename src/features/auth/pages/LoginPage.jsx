import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import { FullPageLoader } from "@/components/common/FullPageLoader";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { useAuth } from "@/features/auth/hooks/useAuth";

function safeReturnPath(location) {
  const from = location.state?.from;
  const path = from ? `${from.pathname || ""}${from.search || ""}${from.hash || ""}` : "/";
  return path.startsWith("/") && !path.startsWith("//") ? path : "/";
}

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, login, isLoggingIn, loginError } = useAuth();

  if (isLoading) return <FullPageLoader />;
  if (isAuthenticated) return <Navigate to={safeReturnPath(location)} replace />;

  async function handleLogin(credentials) {
    await login(credentials);
    navigate(safeReturnPath(location), { replace: true });
  }

  return (
    <Card className="overflow-hidden shadow-[0_24px_70px_rgba(16,35,43,0.10)]">
      <div className="h-2 bg-lime" />
      <CardHeader className="px-6 pb-5 pt-7 sm:px-9 sm:pt-9">
        <BrandLogo className="mb-7" />
        <div className="mb-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-copy-muted">
          <span className="h-px w-6 bg-lime-dark" />Особистий кабінет
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.035em] text-ink">Вхід до системи</h1>
        <p className="mt-1 text-sm leading-6 text-copy-muted">Увійдіть за допомогою робочого облікового запису</p>
      </CardHeader>
      <CardContent className="px-6 pb-8 sm:px-9 sm:pb-9">
        {location.state?.notice && <div role="status" className="mb-5 rounded-xl border border-lime-dark/30 bg-lime-soft px-4 py-3 text-sm font-semibold text-ink">{location.state.notice}</div>}
        <LoginForm onSubmit={handleLogin} isSubmitting={isLoggingIn} serverError={loginError} />
        <Link to="/forgot-password" className="mt-5 block text-center text-sm font-bold text-copy-muted hover:text-ink">Забули пароль?</Link>
      </CardContent>
    </Card>
  );
}
