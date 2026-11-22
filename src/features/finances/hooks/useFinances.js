import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  financesApi,
  paymentsApi,
  expensesApi,
  expenseCategoriesApi,
} from "../api/finances.api";
import { financeScope } from "../utils/finance";
export const financeKeys = {
  all: ["finances"],
  query: (scope, type, filters) => ["finances", scope, type, filters],
};
export function useFinanceQuery(type, filters = {}, enabled = true, entityId) {
  const { user } = useAuth();
  const functions = {
    payments: paymentsApi.list,
    expenses: expensesApi.list,
    categories: expenseCategoriesApi.list,
    ...financesApi,
  };
  return useQuery({
    queryKey: financeKeys.query(
      financeScope(user),
      `${type}/${entityId || ""}`,
      filters,
    ),
    queryFn: ({ signal }) =>
      type === "invoicePayments"
        ? paymentsApi.invoice(entityId, filters, signal)
        : type === "project"
          ? financesApi.project(entityId, filters, signal)
          : type === "paymentDetail"
            ? paymentsApi.detail(entityId, signal)
            : type === "expenseDetail"
              ? expensesApi.detail(entityId, signal)
              : functions[type](filters, signal),
    enabled: Boolean(user && enabled),
    retry: false,
  });
}
export function useFinanceMutation() {
  const client = useQueryClient();
  const { user } = useAuth();
  const scope = financeScope(user);
  return useMutation({
    mutationKey: ["finances", scope],
    gcTime: Infinity,
    mutationFn: ({ kind, action, id, payload, key }) => {
      if (action === "create" && kind !== "categories") {
        const unresolved = client
          .getMutationCache()
          .findAll({ mutationKey: ["finances", scope] })
          .some(
            (mutation) =>
              mutation.state.variables?.kind === kind &&
              mutation.state.variables?.action === "create" &&
              mutation.state.variables?.key !== key &&
              mutation.state.status === "error" &&
              (!mutation.state.error?.status ||
                mutation.state.error.status >= 500),
          );
        if (unresolved)
          throw Object.assign(
            new Error(
              "Спочатку з’ясуйте результат попередньої операції у реєстрі",
            ),
            { status: 409 },
          );
      }
      const api =
        kind === "payments"
          ? paymentsApi
          : kind === "expenses"
            ? expensesApi
            : expenseCategoriesApi;
      return action === "create"
        ? api.create(payload, key)
        : action === "void"
          ? api.void(id, payload.reason)
          : api.update(id, payload);
    },
    retry: false,
    onError: (error, variables) => {
      if (error.status >= 400 && error.status < 500 && variables.key)
        for (const mutation of client
          .getMutationCache()
          .findAll({ mutationKey: ["finances", scope] })) {
          if (
            mutation.state.status === "error" &&
            mutation.state.variables?.key === variables.key
          )
            client.getMutationCache().remove(mutation);
        }
    },
    onSuccess: (_data, variables) => {
      if (variables.key)
        for (const mutation of client
          .getMutationCache()
          .findAll({ mutationKey: ["finances", scope] })) {
          if (
            mutation.state.status === "error" &&
            mutation.state.variables?.key === variables.key
          )
            client.getMutationCache().remove(mutation);
        }
      return Promise.all(
        ["finances", "invoices", "reports", "projects", "dashboard"].map(
          (root) => client.invalidateQueries({ queryKey: [root] }),
        ),
      );
    },
  });
}
export function installFinanceCacheGuard(client) {
  let scope = financeScope(client.getQueryData(["auth", "me"]));
  return client.getQueryCache().subscribe((event) => {
    if (
      event.query.queryKey[0] !== "auth" ||
      event.query.queryKey[1] !== "me" ||
      event.type !== "updated"
    )
      return;
    const next = financeScope(event.query.state.data);
    if (scope === next) return;
    scope = next;
    for (const mutation of client
      .getMutationCache()
      .findAll({ mutationKey: ["finances"] }))
      client.getMutationCache().remove(mutation);
    for (const root of ["finances", "invoices"]) {
      void client.cancelQueries({ queryKey: [root] });
      client.removeQueries({ queryKey: [root] });
    }
  });
}

export function useUncertainFinanceCreates(kind) {
  const { user } = useAuth();
  return useMutationState({
    filters: { mutationKey: ["finances", financeScope(user)], status: "error" },
    select: (mutation) => {
      const { variables, error } = mutation.state;
      return variables?.kind === kind &&
        variables?.action === "create" &&
        variables?.key &&
        (!error?.status || error.status >= 500)
        ? variables
        : null;
    },
  }).filter(Boolean);
}
