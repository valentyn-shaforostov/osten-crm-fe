// Backend codes remain unchanged; modules retain their own translated labels.
export const statusConfig = {
  new: "neutral", in_progress: "warning", in_review: "info", waiting: "info",
  completed: "success", paid: "success", client: "success",
  rejected: "danger", canceled: "danger", cancelled: "danger",
  suspended: "neutral", paused: "neutral", planned: "info",
  postponed: "warning", unpaid: "neutral", partially_paid: "warning",
};
export const priorityConfig = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };
export const badgeTones = {
  neutral: "bg-slate-100 text-slate-700",
  warning: "bg-amber-100 text-amber-900",
  success: "bg-emerald-100 text-emerald-800",
  danger: "bg-red-100 text-red-800",
  info: "bg-blue-100 text-blue-800",
};
export function semanticStatusStyle(value) { return `status-badge ${badgeTones[statusConfig[value] || "neutral"]}`; }
export function semanticPriorityStyle(value) { return `status-badge ${badgeTones[priorityConfig[value] || "neutral"]}`; }
