import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Preserve native table semantics and every action. Dense tables become labeled
// record grids when their container cannot accommodate the column count.
export function DataTable({ className, children, mobile = "cards", ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (mobile !== "cards") return;
    const table = ref.current;
    for (const group of [table.tHead, ...table.tBodies, table.tFoot].filter(Boolean)) {
      group.setAttribute("role", "rowgroup");
      for (const row of group.rows) {
        row.setAttribute("role", "row");
        for (const cell of row.cells) {
          cell.setAttribute("role", cell.tagName === "TH" ? "columnheader" : "cell");
        }
      }
    }
    const headers = [...(table.tHead?.rows[0]?.cells || [])].map(cell => cell.textContent.trim() || cell.getAttribute("aria-label") || "");
    table.dataset.dense = String(headers.length > 7);
    for (const row of table.tBodies[0]?.rows || []) {
      let index = 0;
      for (const cell of row.cells) {
        cell.dataset.label = cell.colSpan === 1 ? headers[index] || "" : "";
        cell.toggleAttribute("data-span", cell.colSpan > 1);
        index += cell.colSpan;
      }
    }
  });
  const table = <table ref={ref} data-mobile={mobile} role="table" className={cn("data-table", className)} {...props}>{children}</table>;
  return mobile === "scroll" ? (
    <div className="table-scroll overflow-x-auto" role="region" aria-label={props["aria-label"] || "Таблиця з горизонтальною прокруткою"} tabIndex={0}>{table}</div>
  ) : table;
}
