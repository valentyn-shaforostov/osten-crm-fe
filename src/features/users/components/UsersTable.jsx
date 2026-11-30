import { OpenRow, RowOpen } from "@/components/ui/row-open";
import { DataTable } from "@/components/ui/data-table";
import { useNavigate } from "react-router-dom";
import { formatDate } from "@/lib/api-data";

export function UsersTable({ users }) {
  const navigate = useNavigate();
  if (!users.length) return <div className="px-6 py-14 text-center text-sm text-copy-muted">Співробітників не знайдено</div>;
  return <div className="overflow-x-auto"><DataTable className="data-table w-full  text-left "><thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>{["Ім’я", "Електронна пошта", "Роль", "Статус", "Дата створення", "Дії"].map((v) => <th key={v} className="px-5  font-semibold">{v}</th>)}</tr></thead><tbody>{users.map((user) => <OpenRow key={user.id} className="border-b border-outline last:border-0 hover:bg-white/50" onOpen={() => navigate(`/users/${user.id}`)}><td data-primary className="px-5 py-4 font-semibold">{[user.first_name, user.last_name].filter(Boolean).join(" ") || "—"}</td><td className="px-5 py-4 text-copy-muted">{user.email}</td><td className="px-5 py-4">{user.role?.name || "—"}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.is_active ? "bg-lime-soft text-ink" : "bg-slate-200 text-copy-muted"}`}>{user.is_active ? "Активний" : "Неактивний"}</span></td><td className="px-5 py-4 text-copy-muted">{formatDate(user.created_at)}</td><td><RowOpen to={`/users/${user.id}`} /></td></OpenRow>)}</tbody></DataTable></div>;
}
