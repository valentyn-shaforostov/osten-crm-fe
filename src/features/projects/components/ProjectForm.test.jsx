import { http, HttpResponse } from "msw";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProjectForm } from "@/features/projects/components/ProjectForm";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";

describe("ProjectForm client search", () => {
  it("sends a server search and lets the user select the result", async () => {
    const searches = [];
    server.use(
      http.get("*/api/v1/clients", ({ request }) => { const search = new URL(request.url).searchParams.get("search") || ""; searches.push(search); return HttpResponse.json({ items: search ? [{ id: "c-found", name: "ТОВ Знайдено", email: "office@example.com", is_archived: false }] : [] }); }),
      http.get("*/api/v1/users", () => HttpResponse.json({ items: [] })),
      http.get("*/api/v1/project-practices", () => HttpResponse.json({ items: [] })),
      http.get("*/api/v1/project-stages", () => HttpResponse.json({ items: [] })),
    );
    const user = userEvent.setup();
    renderWithQuery(<ProjectForm onSubmit={vi.fn()} onCancel={vi.fn()} />);
    const search = screen.getByPlaceholderText("Пошук за назвою, email або телефоном");
    await user.type(search, "Знайдено");
    await user.click(await screen.findByRole("button", { name: /ТОВ Знайдено/ }, { timeout: 2000 }));
    expect(searches).toContain("Знайдено");
    expect(screen.getByText(/Обрано:/)).toHaveTextContent("ТОВ Знайдено");
  });
});
