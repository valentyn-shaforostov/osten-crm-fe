import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { apiClient, ApiError } from "@/api/client";
import { exportReport, safeFilename } from "../api/reports.api";
import { ReportExportMenu } from "../components/ReportExportMenu";
import { renderWithQuery } from "@/test/test-utils";
import { projectId, userId } from "./fixtures";
let get;
let create;
let revoke;
let click;
const types = {
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
const response = (format) => ({
  data: new Blob([format === "pdf" ? "%PDF-1.4" : "PK"], {
    type: types[format],
  }),
  headers: {
    "content-type": types[format],
    "content-disposition": `attachment; filename="Звіт.${format}"`,
  },
});
beforeEach(() => {
  get = vi.spyOn(apiClient, "get");
  create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:report-test");
  revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it.each(
  ["time", "employees", "projects", "events", "leads", "finances"].flatMap(
    (type) => ["xlsx", "pdf"].map((format) => [type, format]),
  ),
)(
  "downloads %s as %s with the exact supported screen filters",
  async (type, format) => {
    const defer = vi.spyOn(globalThis, "setTimeout");
    get.mockResolvedValue(response(format));
    const filters = {
      date_from: "2026-11-01",
      date_to: "2026-11-30",
      project_id: projectId,
      user_id: userId,
      page: 2,
      page_size: 25,
      view: "detailed",
    };
    await exportReport(type, filters, format);
    const [path, config] = get.mock.calls[0];
    expect(path).toBe(`/reports/${type}/export`);
    expect(config.responseType).toBe("blob");
    expect(config.params).toMatchObject({
      date_from: filters.date_from,
      date_to: filters.date_to,
      format,
      view: "detailed",
    });
    if (["time", "employees", "projects", "events", "finances"].includes(type))
      expect(config.params.project_id).toBe(projectId);
    if (["time", "employees"].includes(type))
      expect(config.params.user_id).toBe(userId);
    if (type === "leads") expect(config.params.project_id).toBeUndefined();
    expect(create).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector("a[download]")).toBeNull();
    const cleanup = defer.mock.calls.find(([, delay]) => delay === 1000)?.[0];
    expect(cleanup).toBeTypeOf("function");
    cleanup();
    expect(revoke).toHaveBeenCalledWith("blob:report-test");
  },
);
it.each(["xlsx", "pdf"])(
  "uses only the client-safe endpoint and preview parameters for %s",
  async (format) => {
    get.mockResolvedValue(response(format));
    await exportReport(
      `projects/${projectId}/client-report`,
      {
        date_from: "2026-11-01",
        date_to: "2026-11-30",
        include_employee_name: false,
        user_id: userId,
        page: 4,
      },
      format,
    );
    expect(get.mock.calls[0][1].params).toEqual({
      date_from: "2026-11-01",
      date_to: "2026-11-30",
      include_employee_name: false,
      format,
    });
  },
);
it("sanitizes filenames, decodes RFC5987 and safely handles malformed encoding", () => {
  expect(
    safeFilename(
      "attachment; filename*=UTF-8''%D0%97%D0%B2%D1%96%D1%82.pdf",
      "fallback",
      "pdf",
    ),
  ).toBe("Звіт.pdf");
  expect(
    safeFilename('attachment; filename="../../report.pdf"', "fallback", "pdf"),
  ).not.toMatch(/[\\/]/);
  expect(
    safeFilename("attachment; filename*=UTF-8''%ZZ", "fallback", "pdf"),
  ).toBe("fallback.pdf");
  expect(
    safeFilename('attachment; filename="report.exe"', "fallback", "xlsx"),
  ).toBe("fallback.xlsx");
});
it.each(["application/json", "text/html", "application/pdf"])(
  "never saves invalid %s responses as Excel",
  async (contentType) => {
    get.mockResolvedValue({
      data: new Blob(['{"message":"SQL private"}'], { type: contentType }),
      headers: { "content-type": contentType },
    });
    await expect(exportReport("time", {}, "xlsx")).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(click).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  },
);
it.each([401, 403, 404, 413, 422, 500])(
  "handles binary error status %s without creating a file",
  async (status) => {
    const blob = new Blob(['{"message":"SQL private"}'], {
      type: "application/json",
    });
    blob.text = async () => '{"message":"SQL private"}';
    get.mockRejectedValue(
      new ApiError("request failed", { status, data: blob }),
    );
    await expect(exportReport("time", {}, "pdf")).rejects.toMatchObject({
      status,
    });
    expect(create).not.toHaveBeenCalled();
  },
);
it("prevents duplicate exports while a request is pending", async () => {
  let resolve;
  get.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  renderWithQuery(
    <ReportExportMenu
      path="time"
      filters={{ date_from: "2026-11-01", date_to: "2026-11-30" }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  const excel = screen.getByRole("button", { name: "Завантажити Excel" });
  fireEvent.click(excel);
  fireEvent.click(excel);
  expect(get).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("button", { name: "Формування файлу…" }),
  ).toBeDisabled();
  await act(async () => resolve(response("xlsx")));
  expect(await screen.findByRole("button", { name: "Експорт" })).toBeEnabled();
});
it("shows a safe Ukrainian limit error and allows a retry", async () => {
  get.mockRejectedValue(new ApiError("SQL private", { status: 413 }));
  renderWithQuery(<ReportExportMenu path="time" filters={{}} />);
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  fireEvent.click(screen.getByRole("button", { name: "Завантажити PDF" }));
  await screen.findByText(/Обрана вибірка завелика/);
  expect(screen.queryByText("SQL private")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Експорт" })).toBeEnabled();
});
it("aborts pending exports on unmount or access change", async () => {
  let signal;
  get.mockImplementation((_, config) => {
    signal = config.signal;
    return new Promise(() => {});
  });
  const view = renderWithQuery(<ReportExportMenu path="time" filters={{}} />);
  fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
  fireEvent.click(screen.getByRole("button", { name: "Завантажити PDF" }));
  view.unmount();
  expect(signal.aborted).toBe(true);
  expect(click).not.toHaveBeenCalled();
});
it("restores trigger focus when closed using Escape", () => {
  renderWithQuery(<ReportExportMenu path="time" filters={{}} />);
  const trigger = screen.getByRole("button", { name: "Експорт" });
  fireEvent.click(trigger);
  fireEvent.keyDown(screen.getByRole("button", { name: "Завантажити Excel" }), {
    key: "Escape",
  });
  expect(trigger).toHaveFocus();
  expect(screen.queryByText("Завантажити Excel")).not.toBeInTheDocument();
});

it("rejects a JSON error mislabeled as a successful PDF", async () => {
  get.mockResolvedValue({
    data: new Blob(['{"message":"private"}'], { type: "application/pdf" }),
    headers: { "content-type": "application/pdf" },
  });
  await expect(exportReport("time", {}, "pdf")).rejects.toBeInstanceOf(
    ApiError,
  );
  expect(create).not.toHaveBeenCalled();
});
it("does not download a response that arrives after export cancellation", async () => {
  let resolve;
  get.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const controller = new AbortController();
  const pending = exportReport("time", {}, "pdf", controller.signal);
  controller.abort();
  resolve(response("pdf"));
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(create).not.toHaveBeenCalled();
});
