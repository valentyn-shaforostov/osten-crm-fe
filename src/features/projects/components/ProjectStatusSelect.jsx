import { Select } from "@/components/ui/field";
import { PROJECT_STATUS_OPTIONS } from "@/features/projects/utils/projectLabels";

export function ProjectStatusSelect({ value, disabled, onChange }) { return <Select className="h-9 min-w-40 py-0" aria-label="Статус проєкту" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>{PROJECT_STATUS_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select>; }
