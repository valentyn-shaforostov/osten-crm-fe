import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { LeadConversionWizard } from "./LeadConversionWizard";

const { convert } = vi.hoisted(() => ({ convert: vi.fn() }));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ hasPermission: () => true }) }));
vi.mock("@/features/users/hooks/useUsers", () => ({ useUsers: () => ({ data: { items: [] } }) }));
vi.mock("@/features/projects/hooks/useProjectCatalogs", () => ({
  useProjectCatalog: () => ({ data: { items: [] } }), usePracticeTags: () => ({ data: { items: [] } }),
}));
vi.mock("@/features/leads/hooks/useLeads", () => ({
  useClientMatches: () => ({ data: { items: [] } }),
  useLeadMutations: () => ({ convert: { mutateAsync: convert } }),
}));

it("uses the shared client payload and keeps the new client unassigned", async () => {
  const user = userEvent.setup();
  convert.mockResolvedValue({});
  render(<LeadConversionWizard open lead={{ id: "lead", first_name: "Тестова", last_name: "Особа", responsible_user_id: "manager" }}
    onClose={vi.fn()} onSuccess={vi.fn()} />);
  await user.type(screen.getByLabelText("Веб-сайт"), "https://example.org");
  await user.type(screen.getByLabelText(/Теги клієнта/), "Партнер");
  await user.click(screen.getByRole("button", { name: /Далі: створення/ }));
  await user.click(screen.getByRole("button", { name: "Перевірити дані" }));
  await user.click(screen.getByRole("button", { name: "Підтвердити та створити" }));
  await waitFor(() => expect(convert).toHaveBeenCalledWith(expect.objectContaining({
    client: { mode: "create", data: { client_type: "individual", name: expect.any(String), website: "https://example.org",
      tags: ["Партнер"], contacts: [] } },
    project: expect.objectContaining({ manager_id: null, initiator_id: null, status: "new" }),
  })));
  expect(convert.mock.lastCall[0].project).not.toHaveProperty("start_date");
  expect(convert.mock.lastCall[0].project).not.toHaveProperty("client_id");
});
