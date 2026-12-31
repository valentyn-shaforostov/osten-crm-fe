import { describe, expect, it, vi } from "vitest";
import { read, utils } from "xlsx";
import { collectExportRows, createExportBlob, csvContent, exportTable } from "./exportData";

const columns = [{ key: "name", label: "Назва", value: row => row.name }, { key: "amount", label: "Сума", value: row => row.amount }];
const readBlob = (blob, asBuffer = false) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  if (asBuffer) reader.readAsArrayBuffer(blob); else reader.readAsText(blob);
});

describe("collectExportRows", () => {
  it("exports all filtered pages starting from page one even if the server caps page size", async () => {
    const load = vi.fn().mockResolvedValueOnce({ items: [{ id: 1 }, { id: 2 }], total: 3 }).mockResolvedValueOnce({ items: [{ id: 3 }], total: 3 });
    const filters = { page: 8, page_size: 20, search: "Київ", client_id: "c1", sort: "created_at", order: "desc", assigned_to_me: true };
    const onProgress = vi.fn();
    await expect(collectExportRows(load, filters, { onProgress })).resolves.toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(load.mock.calls.map(([params]) => params)).toEqual([1, 2].map(page => ({ ...filters, page, page_size: 100 })));
    expect(filters.page).toBe(8);
    expect(onProgress.mock.calls).toEqual([[2], [3]]);
  });
  it("reads pages until empty when no total exists and supports a complete contact array", async () => {
    const load = vi.fn().mockResolvedValueOnce({ items: [{ id: 1 }] }).mockResolvedValueOnce({ items: [] });
    await expect(collectExportRows(load)).resolves.toEqual([{ id: 1 }]);
    await expect(collectExportRows(async () => [{ id: "contact" }])).resolves.toEqual([{ id: "contact" }]);
  });
  it("rejects failed pages, repeated pages and early termination instead of returning partial data", async () => {
    const failure = vi.fn().mockResolvedValueOnce({ items: [{ id: 1 }], total: 2 }).mockRejectedValueOnce(new Error("network"));
    await expect(collectExportRows(failure)).rejects.toThrow("network");
    await expect(collectExportRows(async () => ({ items: [{ id: 1 }], total: 2 }))).rejects.toThrow("Список змінився");
    await expect(collectExportRows(async () => ({ items: [{ time_entry_id: "entry-1" }], total: 2 }))).rejects.toThrow("Список змінився");
    const short = vi.fn().mockResolvedValueOnce({ items: [{ id: 1 }], total: 2 }).mockResolvedValueOnce({ items: [], total: 2 });
    await expect(collectExportRows(short)).rejects.toThrow("Список змінився");
  });
  it("stops after cancellation even when the loader cannot cancel its request", async () => {
    const controller = new AbortController();
    const load = vi.fn(async () => { controller.abort(); return { items: [{ id: 1 }], total: 2 }; });
    await expect(collectExportRows(load, {}, { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe("export file formats", () => {
  it("escapes CSV delimiters, quotes, newlines and formulas while preserving Cyrillic and numeric values", () => {
    const csv = csvContent([["Клієнт", "Сума"], ['Київ; "Тест"\nрядок', 12.5], ["  =1+1", -4], ["+380501234567", "@SUM(A1)"]]);
    expect(csv).toBe('\uFEFF"Клієнт";"Сума"\r\n"Київ; ""Тест""\nрядок";"12.5"\r\n"\'  =1+1";"-4"\r\n"\'+380501234567";"\'@SUM(A1)"\r\n');
  });
  it("exports only explicitly chosen columns and handles nulls and booleans", () => {
    expect(exportTable([{ name: null, secret: "hidden", amount: true }], columns)).toEqual([["Назва", "Сума"], ["", "Так"]]);
  });
  it("creates a real BIFF8 XLS with Cyrillic, literal formulas, leading zeroes and numbers", async () => {
    const blob = await createExportBlob([{ name: "Київ", amount: 125.5 }, { name: "=1+1", amount: "00123" }], columns, "xls");
    expect(blob.type).toBe("application/vnd.ms-excel");
    const bytes = await readBlob(blob, true);
    expect(Array.from(new Uint8Array(bytes).slice(0, 8))).toEqual([208, 207, 17, 224, 161, 177, 26, 225]);
    const book = read(bytes, { type: "array" });
    expect(utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { header: 1 })).toEqual([["Назва", "Сума"], ["Київ", 125.5], ["=1+1", "00123"]]);
    expect(book.Sheets[book.SheetNames[0]].A3.f).toBeUndefined();
  });
  it("keeps headers for an empty export and refuses silent XLS cell truncation", async () => {
    const csv = await createExportBlob([], columns, "csv");
    expect(await readBlob(csv)).toContain('"Назва";"Сума"');
    const blob = await createExportBlob([], columns, "xls");
    const book = read(await readBlob(blob, true), { type: "array" });
    expect(utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { header: 1 })).toEqual([["Назва", "Сума"]]);
    await expect(createExportBlob([{ name: "a".repeat(32768) }], columns, "xls")).rejects.toThrow("обмеження XLS");
  });
  it("splits large XLS exports into sheets without dropping records", async () => {
    const rows = Array.from({ length: 65536 }, (_, index) => ({ name: String(index) }));
    const blob = await createExportBlob(rows, [columns[0]], "xls");
    const book = read(await readBlob(blob, true), { type: "array" });
    expect(book.SheetNames).toHaveLength(2);
    expect(book.Sheets[book.SheetNames[0]].A65536.v).toBe("65534");
    expect(book.Sheets[book.SheetNames[1]].A2.v).toBe("65535");
  });
});
