import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DataTable } from "./data-table";
import { Input } from "./input";
import { Modal } from "./modal";

it("keeps card labels aligned after a spanning cell and retains row controls", () => {
  render(<DataTable><thead><tr><th>Проєкт</th><th>Клієнт</th><th>Дії</th></tr></thead><tbody><tr><td colSpan={2}>Проєкт і клієнт</td><td><button>Відкрити</button></td></tr></tbody></DataTable>);
  expect(screen.getByRole("table")).toHaveAttribute("data-mobile", "cards");
  expect(screen.getByText("Проєкт і клієнт")).toHaveAttribute("data-span");
  expect(screen.getByRole("button", { name: "Відкрити" }).closest("td")).toHaveAttribute("data-label", "Дії");
});

it("keeps precise financial values and sorting controls inside a focusable scroll region", () => {
  const sort = vi.fn();
  render(<DataTable mobile="scroll" aria-label="Рахунки"><thead><tr><th><button onClick={sort}>Сума</button></th></tr></thead><tbody><tr><td>1 234 567,89 грн</td></tr></tbody></DataTable>);
  expect(screen.getByRole("region", { name: "Рахунки" })).toHaveAttribute("tabindex", "0");
  expect(screen.getByRole("cell")).toHaveTextContent("1 234 567,89 грн");
  fireEvent.click(screen.getByRole("button", { name: "Сума" }));
  expect(sort).toHaveBeenCalledOnce();
});

it("confirms accidental dismissal of an edited form and keeps its input value", () => {
  const close = vi.fn();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  try {
    render(<Modal open title="Редагування" onClose={close}><form><label>Назва<Input /></label></form></Modal>);
    const input = screen.getByRole("textbox", { name: "Назва" });
    fireEvent.change(input, { target: { value: "Чернетка" } });
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(input).toHaveValue("Чернетка");
    expect(close).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Закрити" }));
    expect(close).toHaveBeenCalledOnce();
  } finally {
    confirm.mockRestore();
  }
});
