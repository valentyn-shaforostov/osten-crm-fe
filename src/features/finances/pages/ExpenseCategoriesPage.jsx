import { Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SettingsAction } from "@/features/settings/components/SettingsAction";
import { DataTable } from "@/components/ui/data-table";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Notice } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFinanceMutation, useFinanceQuery } from "../hooks/useFinances";
import {
  FinancePagination,
  FinanceState,
} from "../components/FinanceShared";
import { operationError } from "../utils/finance";
export function ExpenseCategoriesPage() {
  const [page, setPage] = useState(1),
    [editing, setEditing] = useState(null),
    [error, setError] = useState("");
  const query = useFinanceQuery("categories", { page, page_size: 25 });
  const mutation = useFinanceMutation();
  const save = async (payload, id) => {
    try {
      setError("");
      await mutation.mutateAsync({
        kind: "categories",
        action: id ? "update" : "create",
        id,
        payload,
      });
      setEditing(null);
    } catch (failure) {
      setError(operationError(failure));
    }
  };
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Категорії витрат</h2>
        <Button size="sm" disabled={mutation.isPending} onClick={() => setEditing({})}>
          <Plus className="size-4" />Створити категорію
        </Button>
      </header>
      <Notice kind="error">{error}</Notice>
      {editing && (
        <form
          key={editing.id || "new"}
          className="space-y-3 rounded-xl border border-outline bg-surface p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            void save(
              {
                name: data.get("name").trim(),
                ...(!editing.id ? { code: data.get("code").trim() } : {}),
              },
              editing.id,
            );
          }}
        >
          <Field label="Назва">
            <Input
              name="name"
              defaultValue={editing.name || ""}
              required
              maxLength={255}
              pattern=".*\S.*"
            />
          </Field>
          <Field label="Код">
            <Input
              name="code"
              defaultValue={editing.code || ""}
              disabled={Boolean(editing.id)}
              required
              maxLength={100}
              pattern="[a-z][a-z0-9_]*"
            />
          </Field>
          <Button type="submit" disabled={mutation.isPending}>
            Зберегти
          </Button>
          <Button variant="ghost" onClick={() => setEditing(null)}>
            Закрити форму
          </Button>
        </form>
      )}
      <Card className="overflow-hidden">
        <FinanceState query={query}>
          <div className="overflow-x-auto">
            <DataTable className="data-table w-full text-left ">
              <thead>
                <tr>
                  {["Назва", "Код", "Статус", "Дії"].map((x) => (
                    <th className="p-2" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {query.data?.items.map((row) => (
                  <tr key={row.id}>
                    <td className="p-2">{row.name}</td>
                    <td className="p-2">{row.code}</td>
                    <td className="p-2">
                      {row.is_active ? "Активна" : "Неактивна"}
                    </td>
                    <td className="whitespace-nowrap">
                      <SettingsAction action="edit" label="Редагувати" disabled={mutation.isPending} onClick={() => setEditing(row)} />
                      <SettingsAction action="toggle" label={row.is_active ? "Деактивувати" : "Активувати"}
                        disabled={mutation.isPending} onClick={() => save({ is_active: !row.is_active }, row.id)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <FinancePagination data={query.data} page={page} onPage={setPage} />
        </FinanceState>
      </Card>
    </section>
  );
}
