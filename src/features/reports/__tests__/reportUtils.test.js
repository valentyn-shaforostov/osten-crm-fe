import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import openapi from "../../../../docs/stage-10.1-reports-openapi.json";
import contract from "../api/contract.json";
import {
  allowedTabs,
  apiFilters,
  endpointTemplate,
  presetRange,
  readFilters,
  reportScope,
  reportUrl,
  validDate,
  validateRange,
} from "../utils/reportFilters";
import {
  decimal,
  hours,
  percent,
  reportDateTime,
} from "../utils/reportFormatting";
import { installReportCacheGuard } from "../utils/reportCache";
import { clearAuthenticatedState } from "@/features/auth/hooks/useAuth";
import { authUser, period, projectId, reports, userId } from "./fixtures";

describe("Reports contract and calendar", () => {
  it("matches parameter allowlists to the actual backend OpenAPI", () => {
    for (const [path, methods] of Object.entries(openapi.paths)) {
      expect(contract[path.replace("/api/v1/reports/", "")]).toEqual(
        Object.fromEntries(
          methods.get.parameters
            .filter((x) => x.in === "query")
            .map((x) => [x.name, x.schema]),
        ),
      );
    }
  });
  it.each([
    ["today", "2026-11-17", "2026-11-17", "2026-11-17"],
    ["week", "2026-11-01", "2026-10-26", "2026-11-01"],
    ["month", "2026-11-17", "2026-11-01", "2026-11-30"],
    ["previous", "2026-01-17", "2025-12-01", "2025-12-31"],
    ["month", "2024-02-17", "2024-02-01", "2024-02-29"],
  ])("calculates %s calendar boundaries", (preset, today, from, to) =>
    expect(presetRange(preset, today)).toEqual({
      date_from: from,
      date_to: to,
    }),
  );
  it("uses Kyiv date across a browser UTC month boundary", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-31T23:30:00Z"));
    expect(presetRange()).toEqual({
      date_from: "2026-11-01",
      date_to: "2026-11-30",
    });
    vi.useRealTimers();
  });
  it("validates real dates, ordering and the inclusive 366-day limit", () => {
    expect(validDate("2026-02-30")).toBe(false);
    expect(validDate("2026-11-01T00:00:00Z")).toBe(false);
    expect(
      validateRange({ date_from: "2026-12-01", date_to: "2026-11-01" }),
    ).toMatch(/пізнішою/);
    expect(
      validateRange({ date_from: "2024-01-01", date_to: "2024-12-31" }),
    ).toBe("");
    expect(
      validateRange({ date_from: "2024-01-01", date_to: "2025-01-01" }),
    ).toMatch(/366/);
    expect(validateRange({ date_from: "", date_to: "2026-01-01" })).toMatch(
      /коректні/,
    );
  });
  it("separates summary, detailed, project details and client export parameters", () => {
    const values = {
      ...period,
      project_id: projectId,
      user_id: userId,
      task_id: userId,
      page: 2,
      format: "xlsx",
      include_employee_name: false,
    };
    expect(apiFilters("time", values)).toEqual({
      date_from: period.date_from,
      date_to: period.date_to,
      project_id: projectId,
      user_id: userId,
    });
    expect(apiFilters("time/entries", values)).toHaveProperty(
      "task_id",
      userId,
    );
    expect(apiFilters(`projects/${projectId}`, values)).toEqual({
      date_from: period.date_from,
      date_to: period.date_to,
      user_id: userId,
    });
    expect(
      apiFilters(`projects/${projectId}/client-report/export`, values),
    ).toEqual({
      date_from: period.date_from,
      date_to: period.date_to,
      include_employee_name: false,
      format: "xlsx",
    });
    expect(endpointTemplate("projects/export")).toBe("projects/export");
    expect(apiFilters("projects/export", values)).toHaveProperty(
      "project_id",
      projectId,
    );
  });
  it("preserves false, clamps pagination and keeps only the common period on tab navigation", () => {
    expect(apiFilters("time", { billable: false })).toEqual({
      billable: false,
    });
    expect(
      readFilters(new URLSearchParams("page=-5&page_size=999"), "time"),
    ).toMatchObject({
      page: 1,
      page_size: 100,
      sort_by: "started_at",
      sort_order: "desc",
    });
    expect(reportUrl("events", { ...period, user_id: userId })).not.toContain(
      userId,
    );
  });
});
describe("Precision and RBAC", () => {
  it("formats backend decimals without summation, number conversion or replacing null with zero", () => {
    expect(hours("9007199254740993.50")).toBe(
      "9\u00a0007\u00a0199\u00a0254\u00a0740\u00a0993,50 год",
    );
    expect(percent("150.01")).toBe("150,01 %");
    expect(decimal(null)).toBe("Немає даних");
    expect(reportDateTime("2026-11-17T08:00:02Z")).toBe("17.11.2026 10:00");
    expect(reportDateTime("2026-07-17T08:00:02Z")).toBe("17.07.2026 11:00");
  });
  it("uses dynamic permissions and requires lead source access", () => {
    expect(
      allowedTabs((code) => code === "reports.time.view_own").map((x) => x[0]),
    ).toEqual(["time"]);
    expect(allowedTabs(() => false)).toEqual([]);
    expect(allowedTabs((code) => code === "reports.leads.view")).toEqual([]);
  });
  it("clears reports on permissions change, logout and account switch", async () => {
    const client = new QueryClient();
    client.setQueryData(["auth", "me"], authUser);
    const stop = installReportCacheGuard(client);
    const key = ["reports", reportScope(authUser), "time", {}];
    client.setQueryData(key, { private: true });
    client.setQueryData(["auth", "me"], { ...authUser, permissions: [] });
    expect(client.getQueriesData({ queryKey: ["reports"] })).toEqual([]);
    client.setQueryData(key, { private: true });
    await clearAuthenticatedState(client);
    expect(client.getQueriesData({ queryKey: ["reports"] })).toEqual([]);
    client.setQueryData(key, { private: true });
    client.setQueryData(["auth", "me"], { ...authUser, id: projectId });
    expect(client.getQueriesData({ queryKey: ["reports"] })).toEqual([]);
    stop();
    client.clear();
  });
});
it("cancels in-flight report requests when permissions change", async () => {
  const client = new QueryClient();
  client.setQueryData(["auth", "me"], authUser);
  const stop = installReportCacheGuard(client);
  let signal;
  const pending = client.fetchQuery({
    queryKey: ["reports", reportScope(authUser), "time", {}],
    queryFn: (context) => {
      signal = context.signal;
      return new Promise(() => {});
    },
  });
  const result = pending.catch((error) => error);
  client.setQueryData(["auth", "me"], { ...authUser, permissions: [] });
  await result;
  expect(signal.aborted).toBe(true);
  expect(client.getQueriesData({ queryKey: ["reports"] })).toEqual([]);
  stop();
  client.clear();
});

function matches(schema, value) {
  if (schema.$ref)
    return matches(
      openapi.components.schemas[schema.$ref.split("/").at(-1)],
      value,
    );
  if (schema.anyOf)
    return schema.anyOf.some((option) => matches(option, value));
  if (schema.enum && !schema.enum.includes(value)) return false;
  if (schema.const && schema.const !== value) return false;
  if (schema.type === "null") return value === null;
  if (schema.type === "object")
    return (
      value !== null &&
      typeof value === "object" &&
      (schema.required || []).every((key) => key in value) &&
      Object.entries(schema.properties).every(
        ([key, child]) => !(key in value) || matches(child, value[key]),
      )
    );
  if (schema.type === "array")
    return (
      Array.isArray(value) && value.every((item) => matches(schema.items, item))
    );
  if (schema.type === "integer") return Number.isInteger(value);
  return !schema.type || typeof value === schema.type;
}
it("uses fixtures that satisfy every actual report response schema", () => {
  for (const [path, data] of Object.entries(reports)) {
    const response =
      openapi.paths[`/api/v1/reports/${endpointTemplate(path)}`].get.responses[
        "200"
      ].content["application/json"].schema;
    expect(matches(response, data), path).toBe(true);
  }
});

it("drops inherited object keys and rejects non-finite pagination from URLs", () => {
  expect(
    apiFilters(
      "time",
      JSON.parse('{"constructor":"x","__proto__":"x","toString":"x"}'),
    ),
  ).toEqual({});
  expect(
    readFilters(
      new URLSearchParams("page=Infinity&page_size=Infinity"),
      "time",
    ),
  ).toMatchObject({ page: 1, page_size: 25 });
});
