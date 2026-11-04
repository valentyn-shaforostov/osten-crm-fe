import { Card } from "@/components/ui/card";
import { formatDurationFromSeconds } from "@/features/tasks/utils/time";

export function ActivitySummary({ seconds, period }) {
  const labels = { today: "Відпрацьовано сьогодні", month: "Відпрацьовано цього місяця", search: "Відпрацьовано за вибраний період", all: "Відпрацьовано за весь час" };
  return <Card className="p-5"><p className="text-xs font-semibold uppercase text-copy-faint">{labels[period] || labels.all}</p>{seconds == null ? <p className="mt-2 text-sm text-copy-muted">Загальний підсумок недоступний у відповіді сервера</p> : <p className="mt-2 text-2xl font-extrabold">{formatDurationFromSeconds(seconds)}</p>}</Card>;
}
