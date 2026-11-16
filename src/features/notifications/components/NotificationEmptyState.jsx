import { Bell } from "lucide-react";

export function NotificationEmptyState() {
  return <div className="px-6 py-10 text-center"><Bell aria-hidden="true" className="mx-auto mb-3 size-6 text-copy-muted" /><p className="font-semibold">Сповіщень поки немає</p><p className="mt-2 text-sm text-copy-muted">Тут з’являтимуться повідомлення про важливі зміни у ваших завданнях, подіях і проєктах</p></div>;
}
