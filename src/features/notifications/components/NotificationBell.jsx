import { Bell } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { onResourceUnavailable } from "@/api/client";
import { useNotifications, useNotificationMutations, useUnreadNotificationsCount, notificationKeys } from "../hooks/useNotifications";
import { notificationTarget } from "../utils/notificationUtils";
import { NotificationPopover } from "./NotificationPopover";
import { NotificationList } from "./NotificationList";

export function NotificationBell({ userId }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(null);
  const busy = useRef(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const count = useUnreadNotificationsCount(userId);
  const list = useNotifications(userId, open);
  const mutations = useNotificationMutations(userId);
  const close = useCallback(() => setOpen(false), []);
  const pending = mutations.read.isPending || mutations.unread.isPending || mutations.readAll.isPending;
  const unread = !count.isError && (count.data?.count ?? 0) > 0;
  useEffect(() => onResourceUnavailable(() => {
    client.setQueryData(notificationKeys.list(userId), (old) => old ? { pages: [], pageParams: [] } : old);
    client.invalidateQueries({ queryKey: notificationKeys.user(userId) });
  }), [client, userId]);
  useEffect(() => {
    if (open) return;
    // Restart page-based pagination when reopening, avoiding shifted page boundaries.
    client.setQueryData(notificationKeys.list(userId), (old) => old?.pages.length ? { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) } : old);
    client.invalidateQueries({ queryKey: notificationKeys.list(userId), refetchType: "none" });
  }, [open, userId, client]);

  async function run(action, after) {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try { await action(); after?.(); }
    catch (failure) { setError([403, 404].includes(failure.status) ? "Сповіщення або пов’язаний запис більше недоступні." : "Не вдалося змінити статус сповіщення. Спробуйте ще раз."); }
    finally { busy.current = false; }
  }
  function openItem(item) {
    const go = () => {
      const target = notificationTarget(item.entityType, item.entityId);
      if (target) { close(); navigate(target); }
    };
    run(() => item.isRead ? Promise.resolve() : mutations.read.mutateAsync(item.id), go);
  }
  const seen = new Set();
  const items = (list.data?.pages ?? []).flatMap((page) => page.items).filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id); return true;
  }).map((item) => ({ id: item.id, title: item.title, message: item.message, createdAt: item.created_at, entityType: item.entity_type, entityId: item.entity_id, isRead: item.is_read }));
  return <>
    <Button variant="ghost" size="icon" className="relative" aria-label={unread ? "Сповіщення, є непрочитані" : "Сповіщення"} aria-expanded={open} aria-haspopup="dialog" onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); setOpen((value) => !value); }}>
      <Bell aria-hidden="true" className="size-5" />
      {unread && <span data-testid="notification-unread-dot" aria-hidden="true" className="absolute right-2 top-1.5 size-2 rounded-full bg-red-600 ring-2 ring-canvas" />}
    </Button>
    {open && <NotificationPopover onClose={close} onReadAll={() => run(() => mutations.readAll.mutateAsync())} canReadAll={unread || items.some((item) => !item.isRead)} pending={pending} error={error}>
      <NotificationList items={items} loading={list.isPending} error={list.isError} onRetry={list.refetch} hasMore={list.hasNextPage} loadingMore={list.isFetchingNextPage} onLoadMore={() => list.fetchNextPage()} pending={pending} onOpen={openItem} onToggleRead={(item) => run(() => (item.isRead ? mutations.unread : mutations.read).mutateAsync(item.id))} />
    </NotificationPopover>}
  </>;
}
