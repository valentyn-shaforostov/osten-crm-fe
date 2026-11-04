import { formatDecimalHoursFromSeconds, formatDurationFromSeconds } from "@/features/tasks/utils/time";

export function ActivityDurationDisplay({ seconds, compact = false, mode = "both" }) {
  const duration = formatDurationFromSeconds(seconds);
  const decimal = `${formatDecimalHoursFromSeconds(seconds)} год`;
  if (mode === "duration") return <span>{duration}</span>;
  if (mode === "decimal") return <span>{decimal}</span>;
  if (compact) return <span>{duration}</span>;
  return <span>{decimal}</span>;
}
