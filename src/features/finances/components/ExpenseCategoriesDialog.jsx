import { DataTable } from "@/components/ui/data-table";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Notice } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFinanceMutation, useFinanceQuery } from "../hooks/useFinances";
import {
  FinanceDialog,
  FinancePagination,
  FinanceState,
} from "./FinanceShared";
import { operationError } from "../utils/finance";
export function ExpenseCategoriesDialog({ onClose }) {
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
    <FinanceDialog
      title="Категорії витрат"
      onClose={onClose}
      locked={mutation.isPending}
    >
      <Notice kind="error">{error}</Notice>
      <Button onClick={() => setEditing({})}>Створити категорію</Button>
      {editing && (
        <form
          className="space-y-3"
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
                  <td>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(row)}
                    >
                      Редагувати
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={mutation.isPending}
                      onClick={() =>
                        save({ is_active: !row.is_active }, row.id)
                      }
                    >
                      {row.is_active ? "Деактивувати" : "Активувати"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
        <FinancePagination data={query.data} page={page} onPage={setPage} />
      </FinanceState>
    </FinanceDialog>
  );
}
