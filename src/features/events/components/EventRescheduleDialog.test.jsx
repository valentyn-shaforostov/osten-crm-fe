import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventRescheduleDialog } from "@/features/events/components/EventRescheduleDialog";

describe("EventRescheduleDialog", () => {
  it("submits a manually selected date and time", async () => {
    const onSubmit = vi.fn();
    render(
      <EventRescheduleDialog
        open
        event={{ starts_at: "2026-11-06T10:00:00Z" }}
        initialStartsAt="2026-11-07T14:00"
        initialEndsAt="2026-11-07T15:00"
        onClose={() => {}}
        onSubmit={onSubmit}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Перенести подію" }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      new_starts_at: "2026-11-07T12:00:00.000Z",
      new_ends_at: "2026-11-07T13:00:00.000Z",
    }));
  });
});
