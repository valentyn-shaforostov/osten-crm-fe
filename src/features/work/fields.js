import { z } from "zod";
import { formatDuration, personName } from "@/features/tasks/utils/taskLabels";

export const durationSchema = z.string().refine((value) => !value || (/^\d+:[0-5]\d$/.test(value) && parseDuration(value) <= 2147483647), "Вкажіть години і хвилини у форматі ГГ:ХХ");
export function parseDuration(value) {
  if (!value) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function durationInput(minutes) {
  return minutes == null ? "" : `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export const plannedLabel = (minutes) => minutes == null ? "Не зазначено" : formatDuration(minutes);
export const dateLabel = (value) => value ? value.split("-").reverse().join(".") : "Не зазначено";
export const parseTags = (value) => value.split("\n").map((tag) => tag.trim()).filter(Boolean);

export function changedFields(payload, dirty, aliases = {}) {
  return Object.fromEntries(Object.entries(payload).filter(([name]) => dirty[aliases[name] || name]));
}

export function commonValues(entity, initialProject) {
  const projectId = entity?.project_id ?? entity?.project?.id ?? initialProject?.id ?? "";
  return {
    title: entity?.title ?? "",
    description: entity?.description ?? "",
    project_id: projectId,
    client_id: projectId ? "" : entity?.client_id ?? "",
    location: entity?.location ?? "",
    legacy_correspondence: entity?.legacy_correspondence ?? "",
    duration: durationInput(entity?.planned_minutes),
    tags: (entity?.tags ?? []).join("\n"),
  };
}

export const commonSchema = {
  title: z.string().trim().min(1, "Вкажіть назву").max(255),
  project_id: z.string(),
  client_id: z.string(),
  location: z.string(),
  description: z.string(),
  legacy_correspondence: z.string(),
  duration: durationSchema,
  tags: z.string(),
};

export function commonPayload(values) {
  return {
    title: values.title.trim(),
    description: values.description || null,
    project_id: values.project_id || null,
    client_id: values.project_id ? null : values.client_id || null,
    location: values.location || null,
    legacy_correspondence: values.legacy_correspondence || null,
    planned_minutes: parseDuration(values.duration),
    tags: parseTags(values.tags),
  };
}

export function employeeLabel(person, id) {
  return person ? `${personName(person)}${person.is_active === false ? " · Неактивний" : ""}` : id ? "Не зазначено" : "Не призначено";
}
