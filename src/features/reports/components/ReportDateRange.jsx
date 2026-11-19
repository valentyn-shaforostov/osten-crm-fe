import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/field";
import { presetRange } from "../utils/reportFilters";
export function ReportDateRange({ filters, onChange, compact = false }) {
  const [custom, setCustom] = useState(false);
  const selected =
    ["today", "week", "month", "previous"].find((key) => {
      const range = presetRange(key);
      return (
        filters.date_from === range.date_from &&
        filters.date_to === range.date_to
      );
    }) || "custom";
  return (
    <div
      className={
        compact
          ? "grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center"
          : "grid gap-3 sm:grid-cols-3"
      }
    >
      <label
        className={
          compact
            ? "col-span-2 min-w-0 text-xs font-semibold sm:w-44"
            : "text-xs font-semibold"
        }
      >
        <span className={compact ? "sr-only" : undefined}>Період</span>
        <Select
          className={compact ? "h-9! px-3" : "mt-1 h-10"}
          value={custom ? "custom" : selected}
          onChange={(e) => {
            setCustom(e.target.value === "custom");
            if (e.target.value !== "custom")
              onChange(presetRange(e.target.value));
          }}
        >
          <option value="today">Сьогодні</option>
          <option value="week">Цей тиждень</option>
          <option value="month">Цей місяць</option>
          <option value="previous">Минулий місяць</option>
          <option value="custom">Довільний період</option>
        </Select>
      </label>
      <label
        className={
          compact
            ? "min-w-0 text-xs font-semibold sm:w-36"
            : "text-xs font-semibold"
        }
      >
        <span className={compact ? "sr-only" : undefined}>Період з</span>
        <Input
          className={compact ? "h-9 px-2" : "mt-1 h-10"}
          type="date"
          value={filters.date_from}
          onChange={(e) => {
            setCustom(true);
            onChange({ date_from: e.target.value });
          }}
        />
      </label>
      <label
        className={
          compact
            ? "min-w-0 text-xs font-semibold sm:w-36"
            : "text-xs font-semibold"
        }
      >
        <span className={compact ? "sr-only" : undefined}>Період по</span>
        <Input
          className={compact ? "h-9 px-2" : "mt-1 h-10"}
          type="date"
          value={filters.date_to}
          onChange={(e) => {
            setCustom(true);
            onChange({ date_to: e.target.value });
          }}
        />
      </label>
    </div>
  );
}
