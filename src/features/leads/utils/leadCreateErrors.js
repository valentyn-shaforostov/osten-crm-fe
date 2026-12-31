const labels = { name: "ПІБ / Назва", phone: "Телефон", email: "Email", channel: "Джерело заявки", description: "Короткий опис", responsible_user_id: "Відповідальний" };
const messages = {
  extra_forbidden: "Це поле не підтримується під час створення заявки",
  missing: "Обов’язкове поле",
  too_short: "Значення занадто коротке",
  too_long: "Значення занадто довге",
};
// Keep Ukrainian backend messages; provide Ukrainian text for untranslated responses.
const localized = (message, fallback) => typeof message === "string" && /[а-яіїєґ]/i.test(message) && !/[ыэёъ]/i.test(message) ? message : fallback;
export function leadCreateErrors(error) {
  const issues = error.data?.errors ?? error.data?.detail;
  const fields = {};
  const details = [];
  if (Array.isArray(issues)) for (const issue of issues) {
    const field = (issue.location ?? issue.loc)?.at(-1);
    const message = messages[issue.type] || localized(issue.message ?? issue.msg, "Перевірте правильність значення");
    if (labels[field]) fields[field] = message;
    details.push(`${labels[field] || "Дані заявки"}: ${message}`);
  }
  if (!details.length) for (const [field, message] of Object.entries(error.fieldErrors || {})) {
    fields[field] = localized(message, "Перевірте правильність значення");
    details.push(`${labels[field] || "Дані заявки"}: ${fields[field]}`);
  }
  const fallback = error.status === 422 ? "Перевірте дані заявки" : error.status === 403 ? "Недостатньо прав для створення заявки" : error.status >= 500 ? "Сталася серверна помилка. Спробуйте пізніше" : "Не вдалося створити заявку. Спробуйте ще раз";
  return { fields, message: details.length ? `Не вдалося створити заявку. ${details.join(". ")}` : localized(error.message, fallback) };
}
