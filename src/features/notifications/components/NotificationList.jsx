import { Button } from "@/components/ui/button";
import { NotificationEmptyState } from "./NotificationEmptyState";
import { NotificationItem } from "./NotificationItem";

export function NotificationList({ items, loading, error, onRetry, hasMore, loadingMore, onLoadMore, pending, onOpen, onToggleRead }) {
  if (loading) return <p role="status" className="p-6 text-center text-sm text-copy-muted">Завантажуємо сповіщення…</p>;
  if (error) return <div role="alert" className="p-6 text-center"><p className="mb-3 text-sm">Не вдалося завантажити сповіщення</p><Button size="sm" variant="outline" onClick={onRetry}>Спробувати ще раз</Button></div>;
  if (!items.length) return <NotificationEmptyState />;
  return <><ul aria-label="Список сповіщень">{items.map((item) => <NotificationItem key={item.id} {...item} pending={pending} onOpen={() => onOpen(item)} onToggleRead={() => onToggleRead(item)} />)}</ul>{hasMore && <div className="p-3 text-center"><Button variant="ghost" size="sm" disabled={loadingMore || pending} onClick={onLoadMore}>{loadingMore ? "Завантажуємо…" : "Показати ще"}</Button></div>}</>;
}
