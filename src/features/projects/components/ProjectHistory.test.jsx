import { http, HttpResponse } from "msw";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProjectHistory } from "@/features/projects/components/ProjectHistory";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";

const events = [
  { id: "h1", event_type: "project_created", created_at: "2026-10-30T10:00:00Z", user: { first_name: "Іван" } },
  { id: "h2", event_type: "invoice.created", created_at: "2026-10-30T11:00:00Z", user: { first_name: "Олена" } },
  { id: "h3", event_type: "future.event", created_at: "2026-10-30T12:00:00Z", user: { first_name: "Петро" } },
  { id: "h4", event_type: "invoice_act.created", created_at: "2026-10-30T13:00:00Z", user: { first_name: "Олена" } },
];
describe("ProjectHistory", () => {
  it("hides financial events without permission and keeps unknown events safe", async () => { server.use(http.get("*/api/v1/projects/p1/history", () => HttpResponse.json({ items: events, total: 3 }))); renderWithQuery(<ProjectHistory projectId="p1" canViewFinance={false} />); expect(await screen.findByText("Створено проєкт")).toBeInTheDocument(); expect(screen.queryByText("Створено рахунок")).not.toBeInTheDocument(); expect(screen.getByText("Змінено дані проєкту")).toBeInTheDocument(); });
  it("shows financial events with permission", async () => { server.use(http.get("*/api/v1/projects/p1/history", () => HttpResponse.json({ items: events, total: 4 }))); renderWithQuery(<ProjectHistory projectId="p1" canViewFinance />); expect(await screen.findByText("Створено рахунок")).toBeInTheDocument(); expect(screen.getByText("Створено акт виконаних робіт")).toBeInTheDocument(); });
});
