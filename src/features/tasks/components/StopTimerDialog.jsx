import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { timerDescription } from "@/features/tasks/utils/timeDescription";

function localDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function StopTimerDialog({ timer, task, stoppedAt, pending, error, onClose, onSubmit }) {
  const elapsedMinutes = Math.max(1, Math.round((stoppedAt - new Date(timer.started_at).getTime()) / 60_000));
  const [form, setForm] = useState({
    started_at: localDateTime(timer.started_at),
    hours: Math.floor(elapsedMinutes / 60),
    minutes: elapsedMinutes % 60,
    description: timerDescription(task),
    is_billable: Boolean(timer.is_billable),
  });
  const durationMinutes = Number(form.hours) * 60 + Number(form.minutes);
  return <Modal open title="Зупинити таймер" onClose={onClose}><form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (durationMinutes > 0) onSubmit({ started_at: new Date(form.started_at).toISOString(), duration_seconds: durationMinutes * 60, description: timerDescription(task, form.description), is_billable: form.is_billable }); }}><div className="rounded-xl bg-canvas-soft p-3"><span className="text-xs text-copy-muted">Завдання</span><b className="block">{[task?.task_number, task?.title || task?.name].filter(Boolean).join(" · ") || `Завдання ${timer.task_id}`}</b></div><Field label="Початок"><Input type="datetime-local" required value={form.started_at} onChange={(event) => setForm({ ...form, started_at: event.target.value })} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Години"><Input type="number" min="0" value={form.hours} onChange={(event) => setForm({ ...form, hours: event.target.value })} /></Field><Field label="Хвилини"><Input type="number" min="0" max="59" value={form.minutes} onChange={(event) => setForm({ ...form, minutes: event.target.value })} /></Field></div><Field label="Опис"><textarea className="min-h-24 w-full rounded-xl border border-outline bg-surface p-3 text-sm" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.is_billable} onChange={(event) => setForm({ ...form, is_billable: event.target.checked })} />Оплачуваний час</label>{durationMinutes <= 0 && <p className="text-xs text-danger">Тривалість має бути більшою за нуль</p>}{error && <p className="text-sm text-danger">{error}</p>}<div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Скасувати</Button><Button type="submit" disabled={pending || durationMinutes <= 0}>{pending ? "Зупиняємо…" : "Зупинити й зберегти"}</Button></div></form></Modal>;
}
