import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ClientForm } from "./ClientForm";

it("submits without optional client details or an assigned employee", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  render(<ClientForm onSubmit={save} />);
  await user.selectOptions(screen.getByLabelText("Тип клієнта"), "individual");
  await user.type(screen.getByLabelText("ПІБ / Найменування"), "Синтетична картка");
  await user.click(screen.getByRole("button", { name: "Зберегти" }));
  await waitFor(() => expect(save).toHaveBeenCalledWith({ client_type: "individual", name: "Синтетична картка" }));
});
