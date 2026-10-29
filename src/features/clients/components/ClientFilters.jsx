import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/field";
import { ClientResponsibleSelect } from "@/features/clients/components/ClientResponsibleSelect";
import { CLIENT_TYPE_OPTIONS } from "@/features/clients/constants/clientTypes";

export function ClientFilters({ filters, search, users, onSearch, onChange }) {
  return <div className="grid gap-3 border-b border-outline p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_220px_160px_210px]">
    <div className="relative"><Search className="absolute left-3 top-3.5 size-4 text-copy-faint" /><Input className="h-11 pl-10" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Пошук за назвою, email або телефоном" /></div>
    <Select className="h-11" aria-label="Тип клієнта" value={filters.client_type} onChange={(event) => onChange("client_type", event.target.value)}><option value="">Усі типи</option>{CLIENT_TYPE_OPTIONS.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</Select>
    <ClientResponsibleSelect className="h-11" aria-label="Відповідальний" users={users} value={filters.responsible_user_id} onChange={(event) => onChange("responsible_user_id", event.target.value)} />
    <Select className="h-11" aria-label="Статус" value={filters.is_archived} onChange={(event) => onChange("is_archived", event.target.value)}><option value="false">Активні</option><option value="true">В архіві</option><option value="">Усі статуси</option></Select>
    <Select className="h-11" aria-label="Сортування" value={`${filters.sort}:${filters.order}`} onChange={(event) => onChange("sorting", event.target.value)}><option value="created_at:desc">Спочатку нові</option><option value="created_at:asc">Спочатку старі</option><option value="name:asc">Назва: А–Я</option><option value="name:desc">Назва: Я–А</option><option value="updated_at:desc">Нещодавно змінені</option><option value="updated_at:asc">Давно змінені</option></Select>
  </div>;
}
