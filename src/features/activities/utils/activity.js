export function localDateValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function dayRange(dateValue) {
  const start = new Date(`${dateValue}T00:00:00`);
  const end = new Date(`${dateValue}T23:59:59.999`);
  return { started_from: start.toISOString(), started_to: end.toISOString() };
}

export function currentMonthRange(date = new Date()) {
  const year = date.getFullYear(); const month = date.getMonth();
  return { date_from: localDateValue(new Date(year, month, 1)), date_to: localDateValue(new Date(year, month + 1, 0)) };
}

export function activityProject(entry) { return entry.project || entry.task?.project || null; }
export function activityTask(entry) { return entry.task || null; }
