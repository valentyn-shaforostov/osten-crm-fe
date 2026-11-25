import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/field";
import { errorMessage } from "@/lib/api-data";
import { cn } from "@/lib/utils";

export function BoardViewSwitch({ kanban, onChange }) {
  return (
    <div role="group" aria-label="Вигляд списку" className="flex gap-1 rounded-xl bg-canvas-soft p-1">
      <Button size="sm" variant={kanban ? "ghost" : "outline"} aria-pressed={!kanban} onClick={() => onChange(false)}>Таблиця</Button>
      <Button size="sm" variant={kanban ? "outline" : "ghost"} aria-pressed={kanban} onClick={() => onChange(true)}>Канбан</Button>
    </div>
  );
}

export function KanbanNotice({ notice, clear }) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(clear, notice.kind === "error" ? 5000 : 2200, null);
    return () => window.clearTimeout(timer);
  }, [notice, clear]);

  return createPortal(
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:bottom-6">
      {notice && <div className="max-w-lg rounded-xl shadow-lg">
        <Notice kind={notice.kind}>{notice.text}</Notice>
      </div>}
    </div>,
    document.body,
  );
}

export function KanbanBoard({ label, columns, listKey, loadPage, canMove, onMove, busyId, renderCard, cardLink }) {
  const [dragging, setDragging] = useState(null);
  const mouse = useSensor(MouseSensor, { activationConstraint: { distance: 6 } });
  const touch = useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 7 } });
  const keyboard = useSensor(KeyboardSensor, {
    keyboardCodes: { start: ["Space"], end: ["Space", "Enter"], cancel: ["Escape"] },
    coordinateGetter: (event, { context, currentCoordinates }) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.code) || !context.collisionRect) return;
      event.preventDefault();
      const current = columns.findIndex(({ id }) => id === (context.over?.id ?? context.active.data.current.source));
      const direction = event.code === "ArrowRight" ? 1 : -1;
      for (let index = current + direction; index >= 0 && index < columns.length; index += direction) {
        const id = columns[index].id;
        const target = context.droppableRects.get(id);
        if (!target || context.droppableContainers.get(id)?.disabled) continue;
        const rect = context.collisionRect;
        return { x: currentCoordinates.x + target.left + (target.width - rect.width) / 2 - rect.left, y: currentCoordinates.y };
      }
    },
  });
  const sensors = useSensors(mouse, touch, keyboard);
  const allowed = (item, source, target) => source !== target.id && !busyId && canMove(item, target);
  const end = ({ active, over }) => {
    setDragging(null);
    const { item, source } = active.data.current;
    const target = columns.find((column) => column.id === over?.id);
    if (target && allowed(item, source, target)) onMove(item, target);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={(args) => args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args)}
      onDragStart={({ active }) => setDragging(active.data.current)}
      onDragCancel={() => setDragging(null)} onDragEnd={end}
      accessibility={{ screenReaderInstructions: { draggable: "Натисніть пробіл, щоб підняти картку. Стрілками ліворуч і праворуч виберіть колонку. Натисніть пробіл, щоб опустити картку, або Escape, щоб скасувати." }, announcements: {
        onDragStart: () => "Переміщення картки", onDragOver: ({ over }) => columns.find((column) => column.id === over?.id)?.label,
        onDragEnd: () => "Перетягування завершено", onDragCancel: () => "Переміщення скасовано",
      } }}>
      <div role="region" aria-label={label} tabIndex={0}
        className="flex h-[clamp(19rem,calc(100dvh-19rem),64rem)] min-w-0 max-w-full gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain p-3">
        {columns.map((column) => (
          <KanbanColumn key={column.id} column={column} listKey={listKey} loadPage={loadPage}
            available={Boolean(dragging && allowed(dragging.item, dragging.source, column))}>
            {(item) => <KanbanCard key={item.id} item={item} source={column.id} movable={columns.some((target) => allowed(item, column.id, target))}
              saving={busyId === item.id} renderCard={renderCard} link={cardLink(item)} />}
          </KanbanColumn>
        ))}
        {!columns.length && <p className="p-3 text-sm text-copy-muted">Немає колонок для поточних фільтрів</p>}
      </div>
      {createPortal(<DragOverlay dropAnimation={null}>{dragging && (
        <div className="pointer-events-none w-[min(16rem,80vw)] rounded-xl border border-outline bg-surface p-3 shadow-xl">
          {renderCard(dragging.item)}
        </div>
      )}</DragOverlay>, document.body)}
    </DndContext>
  );
}

function KanbanColumn({ column, listKey, loadPage, available, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id, disabled: !available });
  const query = useInfiniteQuery({
    queryKey: [...listKey, "kanban", column.id, column.filters],
    initialPageParam: 1,
    enabled: !column.filteredOut,
    queryFn: ({ pageParam, signal }) => loadPage({ ...column.filters, page: pageParam }, { signal, serverTotalOnly: true }),
    getNextPageParam: (last, pages, page) => {
      const size = last.pageSize || column.filters.page_size;
      return last.total != null
        ? (page * size < last.total ? page + 1 : undefined)
        : (last.items.length === size && pages.at(-2)?.items[0]?.id !== last.items[0]?.id ? page + 1 : undefined);
    },
    staleTime: 30_000,
  });
  const items = column.filteredOut ? [] : [...new Map(query.data?.pages.flatMap((page) => page.items.map((item) => [item.id, item]))).values()];
  const total = !column.filteredOut ? query.data?.pages[0]?.total : null;

  return (
    <section ref={setNodeRef} aria-label={column.label}
      className={cn("flex min-h-0 w-[min(17rem,80vw)] flex-[1_0_min(17rem,80vw)] flex-col rounded-xl border border-outline bg-canvas-soft",
        column.groupStart && "ml-2", available && "border-lime", isOver && available && "bg-lime-soft ring-2 ring-inset ring-lime")}>
      <header className="flex items-start justify-between gap-2 border-b border-outline p-3">
        <h2 className="min-w-0 break-normal text-sm font-semibold text-ink">
          {column.label}
        </h2>
        {total != null && <span aria-label="Усього в колонці" className="rounded-md bg-surface px-2 py-1 text-xs tabular-nums">{total}</span>}
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-y-contain p-2">
        {column.filteredOut && <p className="p-2 text-sm text-copy-muted">Поза поточним фільтром</p>}
        {!column.filteredOut && query.isPending && <p role="status" className="p-2 text-sm text-copy-muted">Завантажуємо…</p>}
        {items.map(children)}
        {!column.filteredOut && query.isError && <div className="space-y-2 p-2">
          <p role="alert" className="text-sm text-danger">{errorMessage(query.error, "Не вдалося завантажити картки")}</p>
          <Button size="sm" variant="outline" onClick={() => query.isFetchNextPageError ? query.fetchNextPage() : query.refetch()}>Спробувати ще</Button>
        </div>}
        {!column.filteredOut && !query.isPending && !query.isError && !items.length && <p className="rounded-lg border border-dashed border-outline p-3 text-sm text-copy-muted">Немає карток</p>}
        {!column.filteredOut && query.hasNextPage && !query.isFetchNextPageError && <Button className="w-full" size="sm" variant="outline" disabled={query.isFetching}
          onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? "Завантажуємо…" : "Завантажити ще"}</Button>}
      </div>
    </section>
  );
}

function KanbanCard({ item, source, movable, saving, renderCard, link }) {
  const { attributes, setNodeRef, setActivatorNodeRef, listeners, isDragging } = useDraggable({
    id: item.id,
    data: { item, source },
    disabled: !movable,
  });
  return (
    <article ref={setNodeRef} aria-busy={saving}
      className={cn("min-w-0 rounded-xl border border-outline bg-surface shadow-sm", isDragging && "opacity-40")}>
      <Link {...link} {...listeners} ref={setActivatorNodeRef} draggable={false}
        aria-describedby={movable ? attributes["aria-describedby"] : undefined}
        className={cn("block h-full rounded-xl p-3 hover:bg-canvas-soft focus-visible:outline-2 focus-visible:outline-ink",
          movable && "cursor-grab select-none active:cursor-grabbing")}>
        {renderCard(item)}
        {saving && <p role="status" className="mt-2 text-xs text-copy-muted">Виконуємо зміну…</p>}
      </Link>
    </article>
  );
}
