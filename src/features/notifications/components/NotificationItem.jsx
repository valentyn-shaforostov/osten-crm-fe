import { Bell, CalendarDays, FolderKanban, ListTodo, Mail, MailOpen, UserRoundPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatNotificationDate } from "../utils/notificationUtils";

const icons = { task: ListTodo, event: CalendarDays, project: FolderKanban, lead: UserRoundPlus };

// Presentation model, mapped from the verified API at the integration boundary.
export function NotificationItem({ title, message, createdAt, entityType, isRead, pending, onOpen, onToggleRead }) {
  const Icon = Object.hasOwn(icons, entityType) ? icons[entityType] : Bell;
  const ActionIcon = isRead ? MailOpen : Mail;
  return (
    <li className={cn("flex items-start gap-1 border-b border-outline p-2", !isRead && "bg-canvas-soft")}>
      <button type="button" onClick={onOpen} disabled={pending} className="flex min-w-0 flex-1 gap-3 rounded-lg p-2 text-left hover:bg-canvas focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-60">
        <Icon aria-hidden="true" className="mt-1 size-5 shrink-0 text-lime-dark" />
        <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
          <span className={cn("block text-sm", !isRead && "font-bold")}>
            {!isRead && <span className="sr-only">Непрочитане. </span>}{title}
          </span>
          <span className="mt-1 block whitespace-pre-wrap text-sm text-copy-muted">{message}</span>
          <time dateTime={createdAt} className="mt-2 block text-xs text-copy-muted">{formatNotificationDate(createdAt)}</time>
        </span>
        {!isRead && <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-lime-dark" />}
      </button>
      <button type="button" disabled={pending} onClick={onToggleRead} aria-label={isRead ? "Позначити як непрочитане" : "Позначити як прочитане"} title={isRead ? "Позначити як непрочитане" : "Позначити як прочитане"} className="grid size-10 shrink-0 place-items-center rounded-lg text-copy-muted hover:bg-canvas focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-60">
        <ActionIcon aria-hidden="true" className="size-4" />
      </button>
    </li>
  );
}
