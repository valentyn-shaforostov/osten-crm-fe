import { zonedParts } from "@/features/calendar/utils/calendarDates";
export function decimal(value, suffix = "") {
  if (value == null || value === "") return "Немає даних";
  const [whole, fraction = ""] = String(value).split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")},${fraction.padEnd(2, "0")}${suffix}`;
}
export const hours = (value) => decimal(value, " год");
export const percent = (value) => decimal(value, " %");
export function reportDate(value) {
  if (!value) return "—";
  const parts = String(value).slice(0, 10).split("-");
  return parts.length === 3 ? parts.reverse().join(".") : "—";
}
export function reportDateTime(value) {
  if (!value) return "—";
  const p = zonedParts(value);
  return p ? `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}` : "—";
}
export function reportError(error) {
  if (error?.status === 401) return "Сесію завершено. Увійдіть знову";
  if (error?.status === 403)
    return "Недостатньо прав для перегляду або експорту звіту";
  if (error?.status === 404) return "Звіт або пов’язаний запис недоступний";
  if (error?.status === 413)
    return "Обрана вибірка завелика. Зменште період або уточніть фільтри";
  if (error?.status === 422)
    return "Перевірте дати та параметри фільтрації. Максимальний період — 366 днів";
  return "Не вдалося виконати запит. Спробуйте ще раз";
}
