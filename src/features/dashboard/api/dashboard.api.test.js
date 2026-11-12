import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import * as api from "./dashboard.api";

describe("dashboard api", () => {
  const csrf = http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "test-token" }));
  it("loads configuration and preserves backend widget order", async () => {
    server.use(http.get("*/api/v1/dashboard", () => HttpResponse.json({ widgets: [{ code: "my_work_time", sort_order: 1 }, { code: "weekly_calendar", sort_order: 2 }] })));
    await expect(api.getDashboard()).resolves.toMatchObject({ widgets: [{ code: "my_work_time" }, { code: "weekly_calendar" }] });
  });

  it("passes a supported period to an independent widget request", async () => {
    server.use(http.get("*/api/v1/dashboard/widgets/my_work_time", ({ request }) => HttpResponse.json({ period: new URL(request.url).searchParams.get("period"), total_seconds: 3600 })));
    await expect(api.getWidget("my_work_time", { period: "week" })).resolves.toMatchObject({ period: "week", total_seconds: 3600 });
  });

  it("stores only hidden widget codes", async () => {
    let payload;
    server.use(csrf, http.put("*/api/v1/dashboard/preferences", async ({ request }) => { payload = await request.json(); return HttpResponse.json(payload); }));
    await api.updatePreferences({ hidden_widgets: ["weekly_calendar"] });
    expect(payload).toEqual({ hidden_widgets: ["weekly_calendar"] });
  });

  it("uses the dedicated role widget contract", async () => {
    let payload;
    server.use(csrf, http.put("*/api/v1/dashboard/roles/r1/widgets", async ({ request }) => { payload = await request.json(); return HttpResponse.json({ widgets: payload.widgets }); }));
    await api.updateRoleWidgets("r1", ["my_tasks_today"]);
    expect(payload).toEqual({ widgets: ["my_tasks_today"] });
  });
});
