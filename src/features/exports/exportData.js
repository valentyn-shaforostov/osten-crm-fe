const aborted = (signal) => {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
};

export async function collectExportRows(loadPage, filters = {}, { signal, onProgress } = {}) {
  const rows = [];
  const seen = new Set();
  for (let page = 1; ; page += 1) {
    aborted(signal);
    const result = await loadPage({ ...filters, page, page_size: 100 }, signal);
    aborted(signal);
    const items = Array.isArray(result) ? result : result.items;
    if (!Array.isArray(items)) throw new Error("Не вдалося прочитати дані для експорту");
    if (!items.length) {
      if (Number.isFinite(result.total) && rows.length < result.total) {
        throw new Error("Список змінився під час експорту. Оновіть сторінку та повторіть спробу.");
      }
      break;
    }
    for (const item of items) {
      if (item.id != null || item.invoice_id != null || item.time_entry_id != null) {
        const id = String(item.id ?? item.invoice_id ?? item.time_entry_id);
        if (seen.has(id)) throw new Error("Список змінився під час експорту. Оновіть сторінку та повторіть спробу.");
        seen.add(id);
      }
      rows.push(item);
    }
    onProgress?.(rows.length);
    if (Array.isArray(result) || (Number.isFinite(result.total) && rows.length >= result.total)) break;
  }
  return rows;
}

export function exportTable(rows, columns) {
  return [columns.map(({ label }) => label), ...rows.map(row => columns.map(({ value }) => {
    const cell = value(row);
    if (cell == null) return "";
    if (typeof cell === "boolean") return cell ? "Так" : "Ні";
    if (typeof cell === "number") return Number.isFinite(cell) ? cell : "";
    return String(cell);
  }))];
}

export function csvContent(table) {
  const cell = (value) => {
    let text = String(value);
    // Spreadsheet applications must treat user input as text, never formulas.
    if (typeof value === "string" && /^[\s\uFEFF]*[=+@-]/u.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return `\uFEFF${table.map(row => row.map(cell).join(";")).join("\r\n")}\r\n`;
}

export async function createExportBlob(rows, columns, format) {
  const table = exportTable(rows, columns);
  if (format === "csv") return new Blob([csvContent(table)], { type: "text/csv;charset=utf-8" });
  if (format !== "xls") throw new Error("Невідомий формат експорту");
  if (table.some(row => row.some(value => typeof value === "string" && value.length > 32767))) {
    throw new Error("Деякі поля перевищують обмеження XLS. Оберіть CSV або виключіть довгі текстові колонки.");
  }
  const { utils, write } = await import("xlsx");
  const book = utils.book_new();
  // BIFF8 supports 65,536 rows including the header. Preserve all records across sheets.
  const count = Math.max(1, Math.ceil(rows.length / 65535));
  for (let index = 0; index < count; index += 1) {
    const sheet = utils.aoa_to_sheet([table[0], ...table.slice(1 + index * 65535, 1 + (index + 1) * 65535)]);
    sheet["!cols"] = columns.map(({ label }) => ({ wch: Math.max(16, Math.min(40, label.length + 4)) }));
    utils.book_append_sheet(book, sheet, `Дані ${index + 1}`);
  }
  return new Blob([write(book, { bookType: "biff8", type: "array" })], { type: "application/vnd.ms-excel" });
}

export function downloadExport(blob, filename, format) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `osten_${filename}_${new Date().toISOString().slice(0, 10)}.${format}`;
  document.body.appendChild(link);
  try { link.click(); } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
