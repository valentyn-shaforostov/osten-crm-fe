import { useState } from "react";
import { useWatch } from "react-hook-form";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DirectoryPicker } from "@/features/imports/DirectoryPicker";
import { useClient } from "@/features/clients/hooks/useClients";
import { useProject } from "@/features/projects/hooks/useProjects";
import { useAssignmentOptions } from "./useAssignmentOptions";
import { employeeLabel } from "./fields";
import { TASK_PRIORITY_OPTIONS } from "@/features/tasks/utils/taskLabels";

const textarea = "min-h-20 w-full rounded-xl border border-outline bg-surface p-3 text-sm";

export function WorkFields({ register, errors, descriptionLimit, locationLimit }) {
  return <>
    <Field label="Опис" error={errors.description?.message}><textarea maxLength={descriptionLimit} className={textarea} {...register("description")} /></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Локація" error={errors.location?.message}><Input maxLength={locationLimit} {...register("location")} /></Field>
      <Field label="Розрахунковий час" error={errors.duration?.message}><Input placeholder="ГГ:ХХ" {...register("duration")} /></Field>
    </div>
    <Field label="Кореспонденція" error={errors.legacy_correspondence?.message}><textarea className={textarea} {...register("legacy_correspondence")} /></Field>
    <Field label="Теги · по одному на рядок" error={errors.tags?.message}><textarea className={textarea} {...register("tags")} /></Field>
  </>;
}

export function WorkPriority({ register, nullable }) {
  return <Field label="Пріоритет"><Select {...register("priority")}>
    {nullable && <option value="">Не зазначено</option>}
    {TASK_PRIORITY_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
  </Select></Field>;
}

export function WorkRelations({ control, setValue, errors, initialProject, entity }) {
  const [projectId, clientId] = useWatch({ control, name: ["project_id", "client_id"] });
  const [labels, setLabels] = useState({});
  const project = useProject(projectId).data || (initialProject?.id === projectId ? initialProject : null);
  const client = useClient(clientId).data;
  function choose(field, id, name) {
    setLabels((previous) => ({ ...previous, [id]: name }));
    setValue(field, id || "", { shouldDirty: true });
    if (field === "project_id" && id) setValue("client_id", "", { shouldDirty: true });
  }
  return <div className="grid gap-4 sm:grid-cols-2">
    <div className="min-w-0 space-y-2">
      <Field label="Проєкт" error={errors.project_id?.message}><Input readOnly value={labels[projectId] || project?.name || projectId || "Без проєкту"} /></Field>
      <DirectoryPicker field="project" label="Проєкт" onPick={(id, name) => choose("project_id", id, name)} />
      {projectId && <button type="button" className="text-sm underline" onClick={() => choose("project_id", "", "")}>Очистити проєкт</button>}
    </div>
    <div className="min-w-0 space-y-2">
      <Field label="Клієнт" error={errors.client_id?.message}><Input readOnly value={projectId
        ? project?.client?.name || project?.client_name || (projectId === entity?.project_id && entity?.client?.name) || "За проєктом"
        : labels[clientId] || client?.name || clientId || "Не зазначено"} /></Field>
      {!projectId && <DirectoryPicker field="client" onPick={(id, name) => choose("client_id", id, name)} />}
      {!projectId && clientId && <button type="button" className="text-sm underline" onClick={() => choose("client_id", "", "")}>Очистити клієнта</button>}
    </div>
  </div>;
}

export function WorkAssignment({ id, person, name, label, allowed, register, errors }) {
  const options = useAssignmentOptions(id, person);
  const current = options.find((item) => item.id === id);
  return <Field label={label} error={errors[name]?.message}>
    {allowed ? <Select {...register(name)}>
      <option value="">Не призначено</option>
      {options.map((item) => <option key={item.id} value={item.id}>{employeeLabel(item.first_name || item.last_name || item.name || item.email ? item : null, item.id)}</option>)}
    </Select> : <Input value={employeeLabel(current, id)} disabled />}
  </Field>;
}
