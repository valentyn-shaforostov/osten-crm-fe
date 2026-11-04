import { useState } from "react";
import { ActivitySummary } from "@/features/activities/components/ActivitySummary";
import { ActivityTable } from "@/features/activities/components/ActivityTable";
import { useProjectActivities, useProjectActivitiesSummary } from "@/features/activities/hooks/useActivities";

const PAGE_SIZE = 20;
export function ProjectActivities({ projectId }) {
  const [page, setPage] = useState(1);
  const query = useProjectActivities(projectId, { page, page_size: PAGE_SIZE, sort_by: "started_at", sort_order: "desc" });
  const summary = useProjectActivitiesSummary(projectId);
  return <div className="space-y-4"><ActivitySummary seconds={summary.data?.totalDurationSeconds} period="all" /><ActivityTable query={query} page={page} pageSize={PAGE_SIZE} onPage={setPage} /></div>;
}
