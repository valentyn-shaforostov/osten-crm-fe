import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CURRENCIES } from "@/features/invoices/utils/invoiceLabels";
import { decimalToMinor } from "@/features/invoices/utils/money";
import {
  invoicePayload,
  invoiceSchema,
} from "@/features/invoices/utils/invoiceValidation";

function today() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function InvoiceForm({ invoice, onSubmit, onCancel, isPending }) {
  const defaults = {
    issue_date: invoice?.issue_date?.slice(0, 10) || today(),
    due_date: invoice?.due_date?.slice(0, 10) || "",
    description: invoice?.description || "",
    amount: invoice?.amount || "",
    paid_amount: invoice?.paid_amount || "0.00",
    currency: invoice?.currency || "UAH",
    notes: invoice?.notes || "",
  };
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(invoiceSchema),
    defaultValues: defaults,
  });
  useEffect(() => reset(defaults), [invoice]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (values) => {
    try {
      await onSubmit(invoicePayload(values));
    } catch (error) {
      Object.entries(error.fieldErrors || {}).forEach(([field, message]) =>
        setError(field, { message }),
      );
    }
  };
  return (
    <form className="space-y-4" onSubmit={handleSubmit(submit)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Дата виставлення" error={errors.issue_date?.message}>
          <Input type="date" {...register("issue_date")} />
        </Field>
        <Field label="Термін оплати" error={errors.due_date?.message}>
          <Input type="date" {...register("due_date")} />
        </Field>
      </div>
      <Field label="Призначення рахунку" error={errors.description?.message}>
        <Input {...register("description")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Сума" error={errors.amount?.message}>
          <Input
            inputMode="decimal"
            placeholder="0.00"
            {...register("amount")}
          />
        </Field>
        <Field label="Валюта" error={errors.currency?.message}>
          <Select
            {...register("currency")}
            disabled={decimalToMinor(invoice?.paid_amount || "0") > 0n}
          >
            {CURRENCIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Внутрішні примітки" error={errors.notes?.message}>
        <textarea
          className="min-h-24 w-full rounded-xl border border-outline bg-surface px-4 py-3 text-sm outline-none focus:border-ink"
          {...register("notes")}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Скасувати
        </Button>
        <Button type="submit" disabled={isPending || (invoice && !isDirty)}>
          {isPending ? "Зберігаємо…" : "Зберегти"}
        </Button>
      </div>
    </form>
  );
}
