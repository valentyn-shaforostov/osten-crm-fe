import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { CLIENT_TYPES } from "@/features/clients/constants/clientTypes";
import { userDisplayName } from "@/features/clients/utils/clientDisplay";
import { formatDate } from "@/lib/api-data";

export function ClientsTable({ clients }) {
  const navigate = useNavigate();
  if (!clients.length) return <div className="px-6 py-14 text-center text-sm text-copy-muted">Клієнтів не знайдено</div>;
  return <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>{["Назва / ім’я", "Тип клієнта", "Електронна пошта", "Телефон", "Відповідальний", "Дата додавання", "Статус", "Дії"].map((label) => <th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody>{clients.map((client) => <tr key={client.id} tabIndex="0" className="cursor-pointer border-b border-outline last:border-0 hover:bg-white/50 focus:bg-white/50 focus:outline-none" onClick={() => navigate(`/clients/${client.id}`)} onKeyDown={(event) => { if (event.key === "Enter") navigate(`/clients/${client.id}`); }}><td className="px-4 py-4"><span className="block font-semibold">{client.name}</span>{client.tax_code && <span className="mt-0.5 block text-xs text-copy-faint">Код: {client.tax_code}</span>}</td><td className="px-4 py-4">{CLIENT_TYPES[client.client_type] || client.client_type || "—"}</td><td className="px-4 py-4 text-copy-muted">{client.email || "—"}</td><td className="px-4 py-4 text-copy-muted">{client.phone || "—"}</td><td className="px-4 py-4">{client.responsible_user ? userDisplayName(client.responsible_user) : client.responsible_user_name || "—"}</td><td className="px-4 py-4 text-copy-muted">{formatDate(client.created_at)}</td><td className="px-4 py-4"><Status archived={client.is_archived || Boolean(client.archived_at)} /></td><td className="px-4 py-4"><span className="inline-flex items-center gap-1 font-semibold">Переглянути<ChevronRight className="size-4" /></span></td></tr>)}</tbody></table></div>;
}
export function Status({ archived }) { return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${archived ? "bg-slate-200 text-copy-muted" : "bg-lime-soft text-ink"}`}>{archived ? "В архіві" : "Активний"}</span>; }
