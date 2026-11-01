import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AllInvoiceFilters } from "@/features/invoices/components/AllInvoiceFilters";
import { renderWithQuery } from "@/test/test-utils";

const filters = {
  project_id: "",
  client_id: "",
  payment_status: "",
  currency: "",
  issue_date_from: "",
  issue_date_to: "",
  due_date_from: "",
  due_date_to: "",
  sort: "issue_date",
  order: "desc",
};

describe("AllInvoiceFilters", () => {
  it("searches and selects a project by number or name", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onProjectSearch = vi.fn();
    renderWithQuery(<AllInvoiceFilters filters={filters} projects={[{ id: "p1", project_number: "PR-001", name: "Судова справа" }, { id: "p2", project_number: "PR-002", name: "Консультація" }]} clients={[]} onProjectSearch={onProjectSearch} onChange={onChange} onReset={vi.fn()} />);

    await user.type(screen.getByRole("textbox", { name: "Проєкт" }), "PR-002");
    expect(screen.queryByText(/Судова справа/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Консультація" }));

    expect(onProjectSearch).toHaveBeenLastCalledWith("PR-002");
    expect(onChange).toHaveBeenCalledWith("project_id", "p2");
    expect(screen.getByRole("textbox", { name: "Проєкт" })).toHaveValue("Консультація");
  });

  it("searches and selects a client by name, email or phone", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onClientSearch = vi.fn();
    renderWithQuery(<AllInvoiceFilters filters={filters} projects={[]} clients={[{ id: "c1", name: "ТОВ Альфа", email: "office@alpha.ua", phone: "+380671111111" }, { id: "c2", name: "ТОВ Бета", email: "team@beta.ua", phone: "+380672222222" }]} onClientSearch={onClientSearch} onChange={onChange} onReset={vi.fn()} />);

    await user.type(screen.getByRole("textbox", { name: "Клієнт" }), "team@beta.ua");
    expect(screen.queryByText("ТОВ Альфа")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "ТОВ Бета" }));

    expect(onClientSearch).toHaveBeenLastCalledWith("team@beta.ua");
    expect(onChange).toHaveBeenCalledWith("client_id", "c2");
  });

  it("shows an empty result and clears a selected filter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithQuery(<AllInvoiceFilters filters={{ ...filters, project_id: "p1" }} projects={[{ id: "p1", project_number: "PR-001", name: "Судова справа" }]} clients={[]} onChange={onChange} onReset={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Очистити: Проєкт" }));
    expect(onChange).toHaveBeenCalledWith("project_id", "");
    await user.type(screen.getByRole("textbox", { name: "Проєкт" }), "відсутній");
    expect(screen.getByText("Нічого не знайдено")).toBeInTheDocument();
  });
});
