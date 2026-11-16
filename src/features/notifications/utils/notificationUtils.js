const formatter = new Intl.DateTimeFormat("uk-UA", {
  timeZone: "Europe/Kyiv", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function formatNotificationDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : formatter.format(date);
}

const entityRoutes = { task: "/tasks", event: "/events", project: "/projects", lead: "/leads" };

// Only known application routes are allowed. Payload URLs are never followed.
export function notificationTarget(entityType, entityId) {
  const route = Object.hasOwn(entityRoutes, entityType) ? entityRoutes[entityType] : null;
  return route && entityId !== null && entityId !== undefined && String(entityId).length
    ? `${route}/${encodeURIComponent(entityId)}` : null;
}
