import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CalendarAgenda } from "./CalendarAgenda";

const event = { calendar_id: "event:1", entity_type: "event", title: "Зустріч", dateKey: "2026-11-30", time: "14:30" };
const task = { calendar_id: "task:1", entity_type: "task", title: "Підготувати документи", dateKey: "2026-11-30", time: "09:00" };

it("sorts the agenda by date and time and opens the original record", () => {
  const open = vi.fn();
  render(<CalendarAgenda items={[event, task]} date={event.dateKey} onOpen={open} />);
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Підготувати документи09:00", "Зустріч14:30"]);
  fireEvent.click(screen.getByRole("button", { name: /Зустріч/ }));
  expect(open).toHaveBeenCalledWith(event);
});

it("exposes event creation for the selected date when a permitted handler is available", () => {
  const create = vi.fn();
  render(<CalendarAgenda items={[]} date={event.dateKey} onCreate={create} />);
  fireEvent.click(screen.getByRole("button", { name: "Додати подію" }));
  expect(create).toHaveBeenCalledWith(event.dateKey);
});
