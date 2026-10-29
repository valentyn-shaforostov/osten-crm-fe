import { useState } from "react";
import { Clock3, LoaderCircle, LogOut, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useSessions } from "@/features/auth/hooks/useSessions";

function sessionId(session) {
  return session.id ?? session.session_id;
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function errorMessage(error) {
  if ([404, 409].includes(error?.status)) return "Сеанс уже завершено. Список оновлено.";
  return "Не вдалося виконати дію. Спробуйте пізніше.";
}

export function SessionList() {
  const { sessions, isLoading, error, revokeSession, revokeError, isRevoking, logoutAll, logoutAllError, isLoggingOutAll } = useSessions();
  const [confirmation, setConfirmation] = useState(null);
  const [success, setSuccess] = useState("");

  async function confirmAction() {
    setSuccess("");
    try {
      if (confirmation.type === "all") {
        await logoutAll();
        return;
      }
      await revokeSession({ sessionId: sessionId(confirmation.session), isCurrent: Boolean(confirmation.session.is_current) });
      if (!confirmation.session.is_current) setSuccess("Сеанс успішно завершено");
      setConfirmation(null);
    } catch {
      setConfirmation(null);
    }
  }

  if (isLoading) return <div className="flex items-center gap-2 py-6 text-sm text-copy-muted" role="status"><LoaderCircle className="size-4 animate-spin" />Завантажуємо активні сеанси…</div>;
  if (error) return <div role="alert" className="rounded-xl border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger">Не вдалося завантажити активні сеанси</div>;

  return (
    <div className="space-y-3">
      {success && <div role="status" className="rounded-lg border border-lime-dark/30 bg-lime-soft px-3 py-2 text-xs font-semibold">{success}</div>}
      {(revokeError || logoutAllError) && <div role="alert" className="rounded-lg border border-danger/20 bg-danger/8 px-3 py-2 text-xs text-danger">{errorMessage(revokeError || logoutAllError)}</div>}
      {sessions.length === 0 ? (
        <p className="py-4 text-sm text-copy-muted">Активних сеансів не знайдено.</p>
      ) : (
        <ul className={`divide-y divide-outline rounded-lg border border-outline ${sessions.length > 3 ? "max-h-[276px] overflow-y-auto overscroll-contain" : ""}`}>
          {sessions.map((session, index) => {
            const id = sessionId(session);
            const createdAt = formatDate(session.created_at);
            const lastActiveAt = formatDate(session.last_active_at);
            const expiresAt = formatDate(session.expires_at);
            return (
              <li key={id ?? index} className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-canvas-soft text-copy-muted"><Monitor className="size-4" /></span>
                  <div>
                    <div className="text-sm font-bold text-ink">{session.is_current ? "Поточний сеанс" : "Активний сеанс"}</div>
                    <dl className="mt-0.5 space-y-0.5 text-[11px] leading-4 text-copy-muted">
                      {createdAt && <div><dt className="inline">Створено: </dt><dd className="inline">{createdAt}</dd></div>}
                      {lastActiveAt && <div><dt className="inline">Остання активність: </dt><dd className="inline">{lastActiveAt}</dd></div>}
                      {expiresAt && <div><dt className="inline">Діє до: </dt><dd className="inline">{expiresAt}</dd></div>}
                    </dl>
                  </div>
                </div>
                {id && <Button variant="outline" size="sm" onClick={() => setConfirmation({ type: "single", session })}><Clock3 className="size-4" />Завершити сеанс</Button>}
              </li>
            );
          })}
        </ul>
      )}
      <Button size="sm" variant="outline" onClick={() => setConfirmation({ type: "all" })} disabled={sessions.length === 0}><LogOut className="size-4" />Вийти з усіх пристроїв</Button>
      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmation?.type === "all" ? "Вийти з усіх пристроїв?" : "Завершити сеанс?"}
        description={confirmation?.type === "all" ? "Усі активні сеанси, включно з поточним, буде завершено." : confirmation?.session?.is_current ? "Поточний сеанс буде завершено, після чого потрібно буде увійти знову." : "Вибраний сеанс буде завершено."}
        confirmLabel={confirmation?.type === "all" ? "Вийти з усіх пристроїв" : "Завершити"}
        isPending={isRevoking || isLoggingOutAll}
        onConfirm={confirmAction}
        onClose={() => setConfirmation(null)}
        danger
      />
    </div>
  );
}
