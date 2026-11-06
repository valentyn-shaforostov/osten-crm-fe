export function timerDescription(task, value = "") {
  const title = String(task?.title || task?.name || "Завдання").trim();
  const prefix = `${title}.`;
  const text = value.trim();
  return text.startsWith(prefix) ? text : `${prefix}${text ? ` ${text}` : ""}`;
}
