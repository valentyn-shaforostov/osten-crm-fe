export function unwrap(response, keys = []) {
  let data = response.data;
  for (const key of keys) if (data?.[key] !== undefined) return data[key];
  return data?.data ?? data;
}

export function listResult(response, key, { serverTotalOnly = false } = {}) {
  const body = response.data ?? {};
  const nested = body.data && !Array.isArray(body.data) ? body.data : null;
  const items = Array.isArray(body) ? body : body[key] ?? body.items ?? nested?.[key] ?? nested?.items ?? body.data ?? [];
  return {
    items: Array.isArray(items) ? items : [],
    total: body.total ?? body.count ?? body.pagination?.total ?? nested?.total ?? nested?.count ?? (serverTotalOnly ? undefined : Array.isArray(items) ? items.length : 0),
    page: body.page ?? body.pagination?.page ?? nested?.page,
    pageSize: body.page_size ?? body.limit ?? body.pagination?.page_size ?? nested?.page_size,
  };
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  const calendarDate = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("uk-UA", {
    dateStyle: "medium",
    timeZone: calendarDate ? "UTC" : undefined,
  }).format(date);
}

export function errorMessage(error, fallback = "Не вдалося виконати дію") {
  if (error?.status === 403) return "Недостатньо прав для виконання цієї дії";
  if (error?.status === 404) return "Запис не знайдено або він більше недоступний";
  if (error?.status === 409) return error.message || "Операція суперечить поточному стану даних";
  if (error?.status === 422) return error.message || "Перевірте правильність заповнення полів";
  if (error?.status >= 500) return "Сталася серверна помилка. Спробуйте пізніше";
  return error?.message || fallback;
}
