import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export function OpenRow({ onOpen, className = "", ...props }) {
  return <tr {...props} className={`cursor-pointer ${className}`} onClick={event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!event.currentTarget.contains(event.target) || event.target.closest("a, button, input, select, textarea, label, summary, [role='menu'], [role='dialog'], [role='button']")) return;
    if (event.currentTarget.ownerDocument.getSelection()?.type === "Range") return;
    onOpen();
  }} />;
}

export function RowOpen({ to, state, onClick, label = "Відкрити" }) {
  const props = {
    className: "row-open inline-grid size-7 shrink-0 place-items-center rounded text-ink hover:bg-canvas-soft focus-visible:outline focus-visible:outline-2",
    "aria-label": label,
    title: label,
    children: <><span className="row-open-label hidden" aria-hidden="true">{label}</span><ChevronRight className="size-4 shrink-0" aria-hidden="true" /></>,
  };
  return to ? <Link to={to} state={state} {...props} /> : <button type="button" onClick={onClick} {...props} />;
}
