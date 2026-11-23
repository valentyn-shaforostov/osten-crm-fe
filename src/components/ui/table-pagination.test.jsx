import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TablePagination } from "./table-pagination";

describe("TablePagination visibility", () => {
  it.each([0, 1, 20])("hides a single page with %s records", total => {
    render(<TablePagination page={1} pageSize={20} total={total} onPage={vi.fn()} />);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
  it("keeps navigation when multiple pages exist", () => {
    render(<TablePagination page={1} pageSize={20} total={21} onPage={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Далі" })).toBeEnabled();
  });
  it("allows returning after the last page becomes empty", () => {
    render(<TablePagination page={2} pageSize={20} total={1} onPage={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Назад" })).toBeEnabled();
  });
});
