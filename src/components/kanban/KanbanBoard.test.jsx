import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KanbanBoard } from "./KanbanBoard";

const columns = [
  { id: "new", label: "Нова", filters: { status: "new", search: "Договір", page_size: 2 } },
  { id: "waiting", label: "На очікуванні", filteredOut: true, filters: { status: "waiting", search: "Договір", page_size: 2 } },
];

function setup(loadPage, canMove = () => true) {
  const onMove = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><MemoryRouter>
    <KanbanBoard label="Канбан завдань" columns={columns} listKey={["tasks", "list"]}
      loadPage={loadPage} canMove={canMove} onMove={onMove}
      renderCard={(task) => task.title} cardLink={(task) => ({ to: `/tasks/${task.id}` })} />
  </MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}

describe("KanbanBoard", () => {
  it("keeps server totals and filters across pages", async () => {
    const first = { id: "a", title: "Договір А" };
    const loadPage = vi.fn()
      .mockResolvedValueOnce({ items: [first, { id: "b", title: "Договір Б" }], total: 3, pageSize: 2 })
      .mockResolvedValueOnce({ items: [{ id: "c", title: "Договір В" }], total: 3, pageSize: 2 });
    const user = setup(loadPage);
    await screen.findByText("Договір А");
    expect(screen.getByLabelText("Усього в колонці")).toHaveTextContent("3");
    expect(loadPage).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Завантажити ще" }));
    await screen.findByText("Договір В");
    expect(loadPage.mock.calls.map(([params]) => params)).toEqual([1, 2].map((page) => ({
      status: "new", search: "Договір", page_size: 2, page,
    })));
    expect(screen.queryByRole("button", { name: "Завантажити ще" })).not.toBeInTheDocument();
  });

  it("omits totals when the API provides none and keeps read-only cards available without drag instructions", async () => {
    setup(async () => ({ items: [{ id: "a", title: "Договір А" }] }), () => false);
    const card = await screen.findByRole("link", { name: "Договір А" });
    expect(card).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByLabelText("Усього в колонці")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Змінити статус" })).not.toBeInTheDocument();
  });

  it("opens details from the card body and keeps the card free of menus", async () => {
    const lead = { id: "a", title: "Звернення А", phone: "+380501234567" };
    const onMove = vi.fn();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const user = userEvent.setup();
    render(<QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/leads"]}>
        <Routes>
          <Route path="/leads" element={<KanbanBoard label="Канбан звернень" columns={columns} listKey={["leads", "list"]}
            loadPage={async () => ({ items: [lead], total: 1 })} canMove={() => true} onMove={onMove}
            cardLink={(item) => ({ to: `/leads/${item.id}`, "aria-label": item.title })}
            renderCard={(item) => <><p>{item.title}</p><p>{item.phone}</p></>} />} />
          <Route path="/leads/a" element={<h1>Деталі звернення</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>);

    const card = await screen.findByRole("link", { name: lead.title });
    expect(card).toHaveTextContent(lead.phone);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    expect(card).toHaveAttribute("aria-describedby");
    expect(screen.queryByLabelText("Дії з карткою")).not.toBeInTheDocument();

    await user.click(screen.getByText(lead.phone));
    expect(screen.getByRole("heading", { name: "Деталі звернення" })).toBeInTheDocument();
    expect(onMove).not.toHaveBeenCalled();
  });
});
