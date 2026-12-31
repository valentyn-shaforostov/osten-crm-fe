import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ExportButton } from "./ExportButton";
import { createExportBlob, downloadExport } from "./exportData";

vi.mock("./exportData", async importOriginal => ({
  ...await importOriginal(),
  createExportBlob: vi.fn(async () => new Blob(["export"])),
  downloadExport: vi.fn(),
}));
const columns = [{ key: "name", label: "Назва", value: row => row.name }, { key: "email", label: "Email", value: row => row.email }];
beforeEach(() => vi.clearAllMocks());

it("downloads every filtered page with chosen columns and format", async () => {
  const loadPage = vi.fn().mockResolvedValueOnce({ items: [{ id: 1, name: "Перший" }], total: 2 }).mockResolvedValueOnce({ items: [{ id: 2, name: "Другий" }], total: 2 });
  render(<ExportButton loadPage={loadPage} filters={{ page: 3, search: "Київ", sort: "created_at", order: "desc" }} columns={columns} filename="clients" />);
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  fireEvent.click(screen.getByRole("radio", { name: "Excel (XLS)" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Email" }));
  fireEvent.click(screen.getByRole("button", { name: "Завантажити" }));
  await waitFor(() => expect(downloadExport).toHaveBeenCalledOnce());
  expect(loadPage.mock.calls.map(([params]) => params)).toEqual([1, 2].map(page => ({ page, page_size: 100, search: "Київ", sort: "created_at", order: "desc" })));
  expect(createExportBlob).toHaveBeenCalledWith([{ id: 1, name: "Перший" }, { id: 2, name: "Другий" }], [columns[0]], "xls");
  expect(downloadExport).toHaveBeenCalledWith(expect.any(Blob), "clients", "xls");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("shows a failed page and allows retry without downloading incomplete data", async () => {
  const loadPage = vi.fn().mockRejectedValueOnce(new Error("Не вдалося завантажити дані")).mockResolvedValueOnce({ items: [], total: 0 });
  render(<ExportButton loadPage={loadPage} columns={columns} filename="clients" />);
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  fireEvent.click(screen.getByRole("button", { name: "Завантажити" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Не вдалося завантажити дані");
  expect(downloadExport).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Завантажити" }));
  await waitFor(() => expect(downloadExport).toHaveBeenCalledOnce());
});

it("cancels the pending export and can reopen after the request ends", async () => {
  let resolve;
  const loadPage = vi.fn(() => new Promise(done => { resolve = done; }));
  render(<ExportButton loadPage={loadPage} columns={columns} filename="clients" />);
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  fireEvent.click(screen.getByRole("button", { name: "Завантажити" }));
  expect(screen.getByRole("status")).toHaveTextContent("Підготовка файлу");
  fireEvent.click(screen.getByRole("button", { name: "Скасувати" }));
  expect(loadPage.mock.calls[0][1].aborted).toBe(true);
  await act(async () => resolve({ items: [{ id: 1 }], total: 1 }));
  expect(createExportBlob).not.toHaveBeenCalled();
  expect(downloadExport).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

it("disables downloading when no columns are selected", () => {
  render(<ExportButton loadPage={vi.fn()} columns={columns} filename="clients" />);
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  fireEvent.click(screen.getByRole("button", { name: "Зняти всі" }));
  expect(screen.getByRole("button", { name: "Завантажити" })).toBeDisabled();
});
