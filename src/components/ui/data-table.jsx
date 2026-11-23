import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Preserve native table semantics and every action. Dense tables become labeled
// record grids when their container cannot accommodate the column count.
export function DataTable({ className, children, ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const table = ref.current;
    const headers = [...(table.tHead?.rows[0]?.cells || [])].map(cell => cell.textContent.trim() || cell.getAttribute("aria-label") || "");
    table.dataset.dense = headers.length > 7 ? "true" : "false";
    for (const row of table.tBodies[0]?.rows || []) {
      for (const [index, cell] of [...row.cells].entries()) cell.dataset.label = headers[index] || "";
    }
  });
  return <table ref={ref} className={cn("data-table", className)} {...props}>{children}</table>;
}
