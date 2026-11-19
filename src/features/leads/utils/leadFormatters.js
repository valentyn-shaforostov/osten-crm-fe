export const LEAD_STATUSES = { in_progress: "В роботі", rejected: "Відмова", client: "Клієнт" };
export const TARGET_LABELS = { true: "Так", false: "Ні", null: "Не визначено" };
export const EXCLUSION_OPTIONS = [{ value: "", label: "Не виключати" }, { value: "test", label: "Тест" }, { value: "duplicate", label: "Дубль" }, { value: "spam", label: "Спам" }, { value: "invalid_phone", label: "Некоректний телефон" }];
export const SOURCE_OPTIONS = [{ value: "phone", label: "Телефон" }, { value: "referral", label: "Рекомендація" }, { value: "social_media", label: "Соціальні мережі" }, { value: "email", label: "Електронна пошта" }, { value: "other", label: "Інше" }];
export const labelOf = (value, options) => options.find((x) => x.value === value)?.label || value || "Не вказано";
export const personName = (value) => value ? [value.last_name, value.first_name, value.middle_name].filter(Boolean).join(" ") || value.name || value.email : "Не призначено";
export const dateTime = (value) => { if (!value) return "—"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("uk-UA", { dateStyle: "short", timeStyle: "short" }).format(date); };
export const leadName = (lead) => lead?.name || lead?.full_name || lead?.contact_name || "Без назви";
export const leadNumber = (lead) => lead?.lead_number || lead?.number || (lead?.id ? `LEAD-${String(lead.id).padStart(6, "0")}` : "—");

export function leadStatusStyle(status) {
  return {
    in_progress: "bg-amber-100 text-amber-900",
    rejected: "bg-red-100 text-red-800",
    client: "bg-emerald-100 text-emerald-800",
  }[status] || "bg-slate-100 text-copy-muted";
}


const sourceLabels = { ...Object.fromEntries(SOURCE_OPTIONS.map(({ value, label }) => [value, label])), landing: "Сайт", social: "Соціальні мережі" };
export function leadSourceLabel(lead) {
  const value = lead.channel || lead.source;
  return sourceLabels[value] || lead.channel_name || lead.source_name || (value ? "Інше" : "Не вказано");
}
