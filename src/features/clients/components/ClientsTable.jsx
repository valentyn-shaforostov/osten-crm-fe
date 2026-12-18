import { OpenRow, RowOpen } from "@/components/ui/row-open";
import { DataTable } from "@/components/ui/data-table";
import { useNavigate } from "react-router-dom";
import { CLIENT_TYPES } from "@/features/clients/constants/clientTypes";
import { userDisplayName } from "@/features/clients/utils/clientDisplay";
import { formatDate } from "@/lib/api-data";

export function ClientsTable({ clients }) {
  const navigate = useNavigate();
  if (!clients.length) return <div className="px-6 py-14 text-center text-sm text-copy-muted">Клієнтів не знайдено</div>;
  return <div className="overflow-x-auto"><DataTable className="data-table w-full  text-left "><thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>{["Назва / ім’я", "Тип клієнта", "Електронна пошта", "Телефон", "Відповідальний", "Дата додавання", "Статус", "Дії"].map((label) => <th key={label} className="  font-semibold">{label}</th>)}</tr></thead><tbody>{clients.map((client) => <OpenRow key={client.id} className="cursor-pointer border-b border-outline last:border-0 hover:bg-white/50 focus:bg-white/50 focus:outline-none" onOpen={() => navigate(`/clients/${client.id}`)}><td data-primary className=" py-4"><span className="block font-semibold">{client.name}</span>{client.tax_code && <span className="mt-0.5 block text-xs text-copy-faint">Код: {client.tax_code}</span>}</td><td className=" py-4">{CLIENT_TYPES[client.client_type] || client.client_type || "—"}</td><td className=" py-4 text-copy-muted">{client.email || "—"}</td><td className=" py-4 text-copy-muted">{client.phone || "—"}</td><td className=" py-4">{client.responsible_user ? userDisplayName(client.responsible_user) : client.responsible_user_name || "Не призначено"}</td><td className=" py-4 text-copy-muted">{formatDate(client.created_at)}</td><td className=" py-4"><Status archived={client.is_archived || Boolean(client.archived_at)} /></td><td><RowOpen to={`/clients/${client.id}`} /></td></OpenRow>)}</tbody></DataTable></div>;
}
export function Status({ archived }) { return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${archived ? "bg-slate-200 text-copy-muted" : "bg-lime-soft text-ink"}`}>{archived ? "В архіві" : "Активний"}</span>; }
