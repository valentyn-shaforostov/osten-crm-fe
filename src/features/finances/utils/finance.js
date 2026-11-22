import {
  decimalToMinor,
  minorToDecimal,
  formatMoney,
} from "@/features/invoices/utils/money";
export const money = (value, currency) =>
  value == null
    ? "Немає підтверджених даних"
    : formatMoney(String(value).replace(/^-/, ""), currency).replace(
        /^/,
        String(value).startsWith("-") ? "−" : "",
      );
export const reconciliationRequired = (invoice) =>
  (invoice?.reconciliation_status ?? invoice?.payment_reconciliation_status) ===
  "required";
export function normalizeAmount(value) {
  const minor = decimalToMinor(value);
  if (minor == null || minor <= 0n)
    throw new Error("Вкажіть додатну суму, не більше двох знаків після коми");
  return minorToDecimal(minor);
}
export const financeScope = (user) =>
  `${user?.id || "anonymous"}:${[...(user?.permissions || [])].sort().join(",")}`;
export function financeTabs(has) {
  return [
    ["overview", "Огляд", has("finances.company.view")],
    ["payments", "Надходження", has("payments.view")],
    [
      "expenses",
      "Витрати",
      has("expenses.company.view") || has("expenses.project.view"),
    ],
    ["debts", "Заборгованість", has("finances.debts.view")],
  ].filter((x) => x[2]);
}
export function operationError(error) {
  if ([409, 422].includes(error.status) && /paid amount cannot exceed invoice amount/i.test(error.message || "")) return "Сума платежу перевищує залишок за рахунком. Оновіть дані рахунку та перевірте доступний залишок.";
  if (error.status === 409)
    return "Конфлікт даних або сума перевищує залишок. Оновіть операцію та рахунок і перевірте дані. Зміни не перезаписано.";
  if (!error.status)
    return "Результат запиту невідомий. Повторіть той самий запит для безпечної перевірки. Не створюйте іншу операцію до з’ясування результату.";
  if (error.status === 401)
    return "Сесію завершено. Увійдіть до системи повторно";
  if (error.status === 422)
    return "Перевірте суму, дату, категорію та інші обов’язкові поля";
  if (error.status >= 500)
    return "Серверна помилка. Результат операції може бути невідомим; повторіть той самий запит";
  if (error.status === 403) return "Недостатньо прав для цієї операції";
  if (error.status === 404)
    return "Операцію або пов’язаний запис не знайдено чи недоступно";
  return error.message || "Не вдалося виконати операцію";
}
// One in-memory session per open form. An uncertain request freezes its exact payload.
export function createOperationSession(generate = () => crypto.randomUUID()) {
  let pending = false,
    uncertain = false,
    previous = null,
    key = generate();
  return {
    get uncertain() {
      return uncertain;
    },
    async submit(payload, send) {
      if (pending) throw new Error("Операція вже надсилається");
      const serialized = JSON.stringify(payload);
      if (uncertain && previous !== serialized)
        throw new Error(
          "Спочатку повторіть попередній незмінений запит та з’ясуйте його результат",
        );
      if (!uncertain && previous !== null && previous !== serialized)
        key = generate();
      previous = serialized;
      pending = true;
      try {
        const result = await send(payload, key);
        uncertain = false;
        return result;
      } catch (error) {
        uncertain = !error.status || error.status >= 500;
        throw error;
      } finally {
        pending = false;
      }
    },
  };
}
