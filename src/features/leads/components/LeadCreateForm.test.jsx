import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { LeadCreateForm } from "./LeadCreateForm";

it("uses the shared phone prefix and operator formatting and submits the completed number", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<LeadCreateForm users={[]} onSubmit={onSubmit} />);
  await user.type(screen.getByLabelText("ПІБ / Назва"), "Олена");
  const phone = screen.getByLabelText("Телефон");
  expect(phone).toHaveValue("+38 (0");
  await user.type(phone, "67");
  expect(phone).toHaveValue("+38 (067) ");
  await user.type(phone, "123-45-67");
  await user.click(screen.getByRole("button", { name: "Створити звернення" }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ phone: "+38 (067) 123-45-67" })));
});

it("requires a completed number and rejects letters and invalid digit counts", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<LeadCreateForm users={[]} onSubmit={onSubmit} />);
  await user.type(screen.getByLabelText("ПІБ / Назва"), "Олена");
  const phone = screen.getByLabelText("Телефон");
  const submit = screen.getByRole("button", { name: "Створити звернення" });
  await user.click(submit);
  expect(await screen.findByText("Вкажіть номер телефону")).toBeInTheDocument();
  for (const value of ["abcdefg", "123456", "1234567890123456"]) {
    await user.clear(phone);
    await user.type(phone, value);
    await user.click(submit);
  }
  expect(await screen.findByText("Телефон має містити від 7 до 15 цифр")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

it("shows backend errors in Ukrainian inside the form and preserves input", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockRejectedValue({ status: 422, message: "Validation error occurred.", data: { errors: [{ location: ["body", "responsible_user_id"], message: "Invalid value.", type: "extra_forbidden" }] } });
  render(<LeadCreateForm users={[]} onSubmit={onSubmit} />);
  await user.type(screen.getByLabelText("ПІБ / Назва"), "Олена");
  await user.type(screen.getByLabelText("Телефон"), "671234567");
  await user.click(screen.getByRole("button", { name: "Створити звернення" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Відповідальний: Це поле не підтримується під час створення звернення");
  expect(screen.getByLabelText("ПІБ / Назва")).toHaveValue("Олена");
  expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("responsible_user_id");
  expect(screen.queryByText("Validation error occurred.")).not.toBeInTheDocument();
});

it("shows a Ukrainian message for an untranslated server failure", async () => {
  const user = userEvent.setup();
  render(<LeadCreateForm onSubmit={vi.fn().mockRejectedValue({ status: 500, message: "Internal server error" })} />);
  await user.type(screen.getByLabelText("ПІБ / Назва"), "Олена");
  await user.type(screen.getByLabelText("Телефон"), "671234567");
  await user.click(screen.getByRole("button", { name: "Створити звернення" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Сталася серверна помилка. Спробуйте пізніше");
});
