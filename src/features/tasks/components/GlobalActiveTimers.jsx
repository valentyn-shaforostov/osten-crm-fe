import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { Clock3, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as api from "@/features/tasks/api/tasks.api";
import { StopTimerDialog } from "@/features/tasks/components/StopTimerDialog";
import { taskKeys, timeTrackingKeys, useActiveTimers } from "@/features/tasks/hooks/useTasks";
import { errorMessage } from "@/lib/api-data";

function elapsed(startedAt, now) {
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const hours = Math.floor(seconds / 3600); const minutes = Math.floor((seconds % 3600) / 60); const rest = seconds % 60;
  return [hours, minutes, rest].map((value) => String(value).padStart(2, "0")).join(":");
}

export function GlobalActiveTimers({ enabled }) {
  const client = useQueryClient(); const timersQuery = useActiveTimers({ enabled }); const timers = timersQuery.data || []; const [now, setNow] = useState(0); const [stopDialog, setStopDialog] = useState(null);
  useEffect(() => { if (!enabled || !timers.length) return undefined; const interval = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(interval); }, [enabled, timers.length]);
  const tasks = useQueries({ queries: timers.map((timer) => ({ queryKey: taskKeys.detail(timer.task_id), queryFn: () => api.getTask(timer.task_id), enabled: Boolean(timer.task_id), staleTime: 30_000 })) });
  const stop = useMutation({
    mutationFn: async ({ timer, data }) => { let entry = stopDialog?.entry; if (!entry) { entry = await api.stopTimer(timer.id); setStopDialog((current) => ({ ...current, entry })); } return api.updateTimeEntry(entry.id, data); },
    onSuccess: async (_entry, { timer }) => { setStopDialog(null); await Promise.all([client.invalidateQueries({ queryKey: timeTrackingKeys.active }), timer.task_id && client.invalidateQueries({ queryKey: taskKeys.detail(timer.task_id) }), timer.task_id && client.invalidateQueries({ queryKey: taskKeys.timeRoot(timer.task_id) }), timer.task_id && client.invalidateQueries({ queryKey: taskKeys.historyRoot(timer.task_id) }), client.invalidateQueries({ queryKey: taskKeys.lists() }), client.invalidateQueries({ queryKey: taskKeys.dashboards() })]); },
  });
  if (!enabled || !timers.length) return null;
  return <><aside className="sticky top-0 z-50 border-b border-lime-dark/40 bg-ink px-4 py-2.5 text-white shadow-lg sm:px-6 lg:px-[clamp(2rem,3vw,4rem)]" aria-label="Активні таймери"><div className="flex flex-wrap items-center gap-2"><span className="mr-1 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-lime"><Clock3 className="size-4" />Активні таймери</span>{timers.map((timer, index) => { const task = tasks[index]?.data; const stopping = stop.isPending && stopDialog?.timer?.id === timer.id; return <div key={timer.id} className="flex min-w-0 items-center overflow-hidden rounded-lg border border-white/15 bg-white/10 text-xs"><Link to={timer.task_id ? `/tasks/${timer.task_id}` : "/tasks"} className="flex min-w-0 items-center gap-2 px-3 py-1.5 hover:bg-white/10"><span className="max-w-64 truncate font-semibold">{task ? `${task.task_number} · ${task.title}` : `Завдання ${timer.task_id || "без прив’язки"}`}</span><b className="shrink-0 font-mono text-lime">{now ? elapsed(timer.started_at, now) : "00:00:00"}</b></Link><button type="button" disabled={stop.isPending} onClick={() => setStopDialog({ timer, task, entry: null, stoppedAt: Date.now() })} className="inline-flex min-h-8 shrink-0 items-center gap-1 border-l border-white/15 px-2.5 font-semibold text-lime hover:bg-white/10 disabled:opacity-50" aria-label={`Зупинити таймер ${task?.title || "завдання"}`}><Square className="size-3" /><span className="hidden sm:inline">{stopping ? "Зупиняємо…" : "Зупинити"}</span></button></div>; })}</div>{stop.isError && <p className="mt-1 text-xs text-red-200">{errorMessage(stop.error, "Не вдалося зупинити таймер")}</p>}</aside>{stopDialog && <StopTimerDialog timer={stopDialog.timer} task={stopDialog.task} stoppedAt={stopDialog.stoppedAt} pending={stop.isPending} error={stop.isError ? errorMessage(stop.error, "Не вдалося зупинити таймер") : ""} onClose={() => setStopDialog(null)} onSubmit={(data) => stop.mutate({ timer: stopDialog.timer, data })} />}</>;
}
