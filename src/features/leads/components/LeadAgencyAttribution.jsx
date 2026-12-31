import { SettingsAction } from "@/features/settings/components/SettingsAction";
import { DataTable } from "@/components/ui/data-table";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Notice, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BrandLoader } from "@/components/common/BrandLoader";
import { getAgencyAttribution, getCatalog, replaceAgencyAttribution } from "@/features/leads/api/leads.api";
import { attributionErrors, attributionForm, attributionFields, attributionOperators } from "@/features/leads/utils/agencyAttribution";

const configKey = ["leads", "agency-attribution"];

export function LeadAgencyAttribution() {
  const config = useQuery({ queryKey: configKey, queryFn: getAgencyAttribution });
  const agencies = useQuery({ queryKey: ["leads", "catalogs", "agencies", "attribution"], queryFn: async () => {
    const items = [];
    for (let page = 1; ; page++) {
      const result = await getCatalog("agencies", { page, page_size: 200 });
      items.push(...result.items);
      if (!result.items.length || items.length >= result.total) return items;
    }
  } });
  if (config.isPending || agencies.isPending) return <BrandLoader label="Завантажуємо налаштування таргетолога…" />;
  if (config.isError || agencies.isError) return <Card className="space-y-3 p-5"><Notice kind="error">{(config.error || agencies.error).message}</Notice><Button variant="outline" onClick={() => { config.refetch(); agencies.refetch(); }}>Повторити завантаження</Button></Card>;
  return <AttributionForm initial={config.data} agencies={agencies.data} />;
}

function AttributionForm({ initial, agencies }) {
  const qc = useQueryClient();
  const [saved, setSaved] = useState(() => attributionForm(initial));
  const [form, setForm] = useState(() => attributionForm(initial));
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState(null);
  const mutation = useMutation({ mutationFn: replaceAgencyAttribution });
  const errors = attributionErrors(form, agencies);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const update = (index, changes) => { setNotice(null); setForm((current) => ({ ...current, rules: current.rules.map((rule, i) => i === index ? { ...rule, ...changes } : rule) })); };
  const options = (value, activeOnly) => <><option value="">Виберіть таргетолога</option>{value && !agencies.some((a) => a.id === value) && <option value={value} disabled>Таргетолог недоступний</option>}{agencies.filter((a) => !activeOnly || a.is_active === true || a.id === value).map((a) => <option key={a.id} value={a.id} disabled={activeOnly && a.is_active !== true}>{a.name}{a.is_active !== true ? " (неактивно)" : ""}</option>)}</>;
  const save = async (event) => {
    event.preventDefault(); setSubmitted(true); setNotice(null);
    if (Object.keys(errors).length) return;
    try {
      await mutation.mutateAsync(form);
      const next = attributionForm(form);
      setSaved(next); setForm(next); setSubmitted(false);
      qc.setQueryData(configKey, next);
      setNotice({ text: "Налаштування збережено" });
    } catch (error) {
      const details = Object.entries(error.fieldErrors || {}).map(([field, message]) => `${field}: ${message}`);
      setNotice({ kind: "error", text: [error.message, ...details].filter(Boolean).join(". ") });
    }
  };
  const add = () => {
    const used = new Set(form.rules.map((rule) => Number(rule.priority)));
    let priority = 0;
    while (used.has(priority)) priority++;
    setForm({ ...form, rules: [...form.rules, { agency_id: "", field: "utm_source", operator: "equals", pattern: "", priority, is_active: true }] });
    setNotice(null);
  };
  return <Card className="space-y-5 p-5"><div><h2 className="section-title  ">Автоматичне визначення таргетолога</h2><p className="mt-2 text-sm text-copy-muted">Таргетолог визначається за першим правилом, яке спрацювало. Правила з меншим пріоритетом перевіряються раніше. Регістр і пробіли на початку та в кінці ігноруються. Якщо жодне правило не спрацювало, використовується резервний таргетолог. Зміни діють лише для нових заявок.</p></div>
    <form onSubmit={save} noValidate className="space-y-5">
      <fieldset disabled={mutation.isPending} className="min-w-0 space-y-5">
        <Field label="Резервний таргетолог (обов’язково)" error={submitted && errors.fallback_agency_id}><Select required value={form.fallback_agency_id} onChange={(e) => { setForm({ ...form, fallback_agency_id: e.target.value }); setNotice(null); }}>{options(form.fallback_agency_id, true)}</Select></Field>
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold">Правила ({form.rules.length}/200)</h3><Button type="button" variant="outline" disabled={form.rules.length >= 200} onClick={add}><Plus className="size-4" />Додати правило</Button></div>
        {submitted && errors.rules && <Notice kind="error">{errors.rules}</Notice>}
        <div className="overflow-x-auto"><DataTable className="data-table w-full  text-left "><thead><tr>{["Таргетолог", "Поле", "Оператор", "Шаблон", "Пріоритет", "Увімкнено", ""].map((label, i) => <th key={i} className="px-2 pb-3">{label}</th>)}</tr></thead><tbody>{form.rules.map((rule, index) => <tr key={index} className="border-t border-outline align-top">
          <td className="min-w-52 p-2"><Select aria-label={`Таргетолог правила ${index + 1}`} value={rule.agency_id} onChange={(e) => update(index, { agency_id: e.target.value })}>{options(rule.agency_id, rule.is_active)}</Select></td>
          <td className="p-2"><Select aria-label={`Поле правила ${index + 1}`} value={rule.field} onChange={(e) => update(index, { field: e.target.value })}>{attributionFields.map((field) => <option key={field}>{field}</option>)}</Select></td>
          <td className=" p-2"><Select aria-label={`Оператор правила ${index + 1}`} value={rule.operator} onChange={(e) => update(index, { operator: e.target.value })}>{Object.entries(attributionOperators).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></td>
          <td className=" p-2"><Input aria-label={`Шаблон правила ${index + 1}`} maxLength={255} value={rule.pattern} onChange={(e) => update(index, { pattern: e.target.value })} />{submitted && errors[index] && <p role="alert" className="mt-2 text-xs text-danger">{errors[index]}</p>}</td>
          <td className="w-32 p-2"><Input aria-label={`Пріоритет правила ${index + 1}`} type="number" min="0" step="1" value={rule.priority} onChange={(e) => update(index, { priority: e.target.value })} /></td>
          <td className="p-2 pt-5"><input aria-label={`Увімкнути правило ${index + 1}`} type="checkbox" checked={rule.is_active} onChange={(e) => update(index, { is_active: e.target.checked })} /></td>
          <td className="p-2"><SettingsAction action="delete" label={`Видалити правило ${index + 1}`} onClick={() => { setForm({ ...form, rules: form.rules.filter((_, i) => i !== index) }); setNotice(null); }} /></td>
        </tr>)}</tbody></DataTable>{!form.rules.length && <p className="py-5 text-sm text-copy-muted">Правил поки немає. Для нових заявок використовується резервний таргетолог.</p>}</div>
        <div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={!dirty} onClick={() => { setForm(attributionForm(saved)); setSubmitted(false); setNotice(null); }}>Скасувати зміни</Button><Button type="submit" disabled={!dirty}>{mutation.isPending ? "Зберігаємо…" : "Зберегти"}</Button></div>
      </fieldset><Notice kind={notice?.kind}>{notice?.text}</Notice>
    </form></Card>;
}
