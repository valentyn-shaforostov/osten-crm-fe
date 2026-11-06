import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "@/lib/api-data";

export function UsersTable({ users, canManage }) {
  if (!users.length) return <div className="px-6 py-14 text-center text-sm text-copy-muted">Співробітників не знайдено</div>;
  return <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>{["Ім’я", "Електронна пошта", "Роль", "Статус", "Дата створення", "Дії"].map((v) => <th key={v} className="px-5 py-3 font-semibold">{v}</th>)}</tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-b border-outline last:border-0 hover:bg-white/50"><td className="px-5 py-4 font-semibold">{[user.first_name, user.last_name].filter(Boolean).join(" ") || "—"}</td><td className="px-5 py-4 text-copy-muted">{user.email}</td><td className="px-5 py-4">{user.role?.name || "—"}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.is_active ? "bg-lime-soft text-ink" : "bg-slate-200 text-copy-muted"}`}>{user.is_active ? "Активний" : "Неактивний"}</span></td><td className="px-5 py-4 text-copy-muted">{formatDate(user.created_at)}</td><td className="px-5 py-4"><Link className="inline-flex items-center gap-1 font-semibold text-ink hover:underline" to={`/users/${user.id}`}>{canManage ? "Керувати" : "Переглянути"}<ChevronRight className="size-4" /></Link></td></tr>)}</tbody></table></div>;
}
