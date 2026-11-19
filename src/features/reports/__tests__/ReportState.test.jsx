import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ReportState } from "../components/ReportTable";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("preserves the measured report height during refetch without displaying stale data", async () => {
  let resize;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  const bounds = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue({ height: 720 });
  const ready = { isPending: false, isFetching: false, isError: false };
  const view = render(
    <ReportState query={ready}>
      <p>Попередня вибірка</p>
    </ReportState>,
  );
  await act(async () => resize());
  view.rerender(
    <ReportState query={{ ...ready, isFetching: true }}>
      <p>Попередня вибірка</p>
    </ReportState>,
  );
  expect(screen.queryByText("Попередня вибірка")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Завантаження звіту").parentElement).toHaveStyle(
    { minHeight: "720px" },
  );
  bounds.mockReturnValue({ height: 480 });
  view.rerender(
    <ReportState query={ready}>
      <p>Нова вибірка</p>
    </ReportState>,
  );
  expect(screen.getByText("Нова вибірка").parentElement).not.toHaveStyle({
    minHeight: "720px",
  });
  await act(async () => resize());
  view.rerender(
    <ReportState query={{ ...ready, isFetching: true }}>
      <p>Нова вибірка</p>
    </ReportState>,
  );
  expect(screen.getByLabelText("Завантаження звіту").parentElement).toHaveStyle(
    { minHeight: "480px" },
  );
});

it("supports initial loading and errors when ResizeObserver is unavailable", async () => {
  vi.stubGlobal("ResizeObserver", undefined);
  const view = render(<ReportState query={{ isPending: true }} />);
  expect(screen.getByLabelText("Завантаження звіту")).toBeInTheDocument();
  view.rerender(
    <ReportState
      query={{ isError: true, error: { status: 403 }, refetch: vi.fn() }}
    />,
  );
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Недостатньо прав"),
  );
});
