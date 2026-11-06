import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { getCalendar } from "@/features/calendar/api/calendar.api";
import { server } from "@/test/server";

describe("calendar API", () => {
  it("uses the unified endpoint and repeated multi-value parameters", async () => {
    let search;
    server.use(http.get("*/calendar", ({ request }) => {
      search = new URL(request.url).searchParams;
      return HttpResponse.json({ items: [{ id: "t1", calendar_id: "task:t1", entity_type: "task" }] });
    }));
    const items = await getCalendar({ from: "2026-11-02", to: "2026-11-08", user_ids: ["u1", "u2"], types: ["task", "event"] });
    expect(search.getAll("user_ids")).toEqual(["u1", "u2"]);
    expect(search.getAll("types")).toEqual(["task", "event"]);
    expect(items).toHaveLength(1);
  });
});
