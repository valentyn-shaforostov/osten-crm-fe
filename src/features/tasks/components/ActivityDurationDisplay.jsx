import { formatDecimalHoursFromSeconds, formatDurationFromSeconds } from "@/features/tasks/utils/time";

export function ActivityDurationDisplay({ seconds, compact = false, mode = "decimal" }) {
  const duration = formatDurationFromSeconds(seconds);
  const decimal = `${formatDecimalHoursFromSeconds(seconds)} год`;
  if (mode === "duration") return <span>{duration}</span>;
  if (mode === "decimal") return <span>{decimal}</span>;
  if (mode === "both") return <span className="inline-flex flex-col"><span>{duration}</span><span className="text-xs text-copy-faint">{decimal}</span></span>;
  if (compact) return <span>{duration}</span>;
  return <span>{decimal}</span>;
}
