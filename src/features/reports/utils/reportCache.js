import { reportScope } from "./reportFilters";
export function installReportCacheGuard(client) {
  let scope = reportScope(client.getQueryData(["auth", "me"]));
  return client.getQueryCache().subscribe((event) => {
    if (
      event.query.queryKey[0] !== "auth" ||
      event.query.queryKey[1] !== "me" ||
      event.type !== "updated"
    )
      return;
    const next = reportScope(event.query.state.data);
    if (next === scope) return;
    scope = next;
    void client.cancelQueries({ queryKey: ["reports"] });
    client.removeQueries({ queryKey: ["reports"] });
  });
}
