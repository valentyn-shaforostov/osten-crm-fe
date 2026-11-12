import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { NewLeadsWidget, TeamWorkloadWidget } from "./AnalyticsWidgets";

describe("TeamWorkloadWidget", () => {
  it("rounds completion percentage to tenths", () => {
    render(
      <MemoryRouter>
        <TeamWorkloadWidget
          definition={{}}
          query={{
            isPending: false,
            isError: false,
            data: {
              employees: [{
                employee_id: "u1",
                employee_name: "Павло Ковальов",
                target_seconds: 453600,
                total_seconds: 19680,
                completion_percent: "4.342592592592592592592592593",
              }],
            },
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("4,3%")).toBeInTheDocument();
  });
});

describe("NewLeadsWidget", () => {
  it("shows only totals and changes its own period", async () => {
    const user = userEvent.setup();
    const onPeriodChange = vi.fn();
    render(
      <MemoryRouter>
        <NewLeadsWidget
          definition={{}}
          period="today"
          onPeriodChange={onPeriodChange}
          query={{
            isPending: false,
            isError: false,
            data: {
              count: 3,
              pending_count: 2,
              leads: [{ id: "lead-1", title: "Тестовий лід з лендингу" }],
            },
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.queryByText("Тестовий лід з лендингу")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Тиждень" }));
    expect(onPeriodChange).toHaveBeenCalledWith("week");
  });
});
