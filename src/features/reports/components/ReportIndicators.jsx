import {
  PROJECT_STATUSES,
  projectStatusStyle,
} from "@/features/projects/utils/projectLabels";
import { percent } from "../utils/reportFormatting";
export function Completion({ value }) {
  if (value == null) return <span>План не визначено</span>;
  return (
    <div className="min-w-28">
      <span>{percent(value)}</span>
      <progress
        className="mt-1 h-2 w-full accent-[#9FBE73]"
        max="100"
        value={Math.min(100, Math.max(0, Number(value) || 0))}
        aria-label="Виконання плану"
      />
    </div>
  );
}
export function ProjectStatus({ value }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold ${projectStatusStyle(value)}`}
    >
      {PROJECT_STATUSES[value] || "Статус не надано"}
    </span>
  );
}
