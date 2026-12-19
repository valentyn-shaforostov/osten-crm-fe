import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import * as api from "@/features/projects/api/projects.api";
import * as catalogs from "@/features/projects/api/catalogs.api";
import { server } from "@/test/server";

const csrf = http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf-projects" }));
describe("projects API", () => {
  it("normalizes lists and forwards server filters", async () => { server.use(http.get("*/api/v1/projects", ({ request }) => { const url = new URL(request.url); expect(url.searchParams.get("status")).toBe("in_progress"); return HttpResponse.json({ projects: [{ id: "p1", name: "Супровід" }], total: 31, page: 2, page_size: 20 }); })); await expect(api.getProjects({ status: "in_progress", page: 2 })).resolves.toMatchObject({ items: [{ id: "p1" }], total: 31, page: 2 }); });

  it("fills visible pages and counts projects without completed matches", async () => {
    const projects = [
      ...Array.from({ length: 99 }, (_, id) => ({ id, status: "completed" })),
      { id: 99, status: "new" },
      { id: 100, status: "completed" },
      { id: 101, status: "suspended" },
      { id: 102, status: "in_progress" },
    ];
    const requests = [];
    server.use(http.get("*/api/v1/projects", ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = Number(params.get("page"));
      const pageSize = Number(params.get("page_size"));
      const status = params.get("status");
      expect(params.get("search")).toBe("Договір");
      expect(params.get("sort")).toBe("name");
      requests.push([status, page]);
      const matches = status ? projects.filter((project) => project.status === status) : projects;
      return HttpResponse.json({ items: matches.slice((page - 1) * pageSize, page * pageSize), total: matches.length });
    }));

    const filters = { search: "Договір", sort: "name", page_size: 2 };
    await expect(api.getUnfinishedProjects({ ...filters, page: 1 })).resolves.toMatchObject({
      items: [projects[99], projects[101]], total: 3, page: 1,
    });
    await expect(api.getUnfinishedProjects({ ...filters, page: 2 })).resolves.toMatchObject({
      items: [projects[102]], total: 3, page: 2,
    });
    expect(requests).toContainEqual(["completed", 1]);
    expect(requests).toContainEqual([null, 2]);
    await expect(api.getProjects({ ...filters, page: 1, status: "completed" })).resolves.toMatchObject({
      items: projects.slice(0, 2), total: 100,
    });
  });
  it("loads a deep unfinished page directly when there are no completed matches", async () => {
    const requests = [];
    const projects = Array.from({ length: 3000 }, (_, id) => ({ id, status: "new" }));
    server.use(http.get("*/api/v1/projects", ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = Number(params.get("page"));
      const pageSize = Number(params.get("page_size"));
      const status = params.get("status");
      requests.push([status, page, pageSize]);
      const matches = status ? [] : projects;
      return HttpResponse.json({
        items: matches.slice((page - 1) * pageSize, page * pageSize),
        total: matches.length, page, page_size: pageSize,
      });
    }));

    await expect(api.getUnfinishedProjects({ page: 100, page_size: 20 })).resolves.toMatchObject({
      items: projects.slice(1980, 2000), page: 100, total: 3000,
    });
    expect(requests).toEqual([["completed", 1, 1], [null, 100, 20]]);
  });

  it("loads details, notes and history", async () => { server.use(http.get("*/api/v1/projects/p1", () => HttpResponse.json({ project: { id: "p1" } })), http.get("*/api/v1/projects/p1/notes", () => HttpResponse.json({ notes: [{ id: "n1" }], total: 1 })), http.get("*/api/v1/projects/p1/history", () => HttpResponse.json({ history: [{ id: "h1" }], total: 1 }))); await expect(api.getProject("p1")).resolves.toMatchObject({ id: "p1" }); await expect(api.getProjectNotes("p1")).resolves.toMatchObject({ items: [{ id: "n1" }] }); await expect(api.getProjectHistory("p1")).resolves.toMatchObject({ items: [{ id: "h1" }] }); });
  it("uses CSRF on project and note mutations", async () => { const check = (request) => expect(request.headers.get("x-csrf-token")).toBe("csrf-projects"); server.use(csrf,
    http.post("*/api/v1/projects", async ({ request }) => { check(request); return HttpResponse.json({ project: { id: "p1", ...await request.json() } }); }),
    http.patch("*/api/v1/projects/p1", async ({ request }) => { check(request); return HttpResponse.json({ project: { id: "p1", ...await request.json() } }); }),
    http.patch("*/api/v1/projects/p1/status", async ({ request }) => { check(request); return HttpResponse.json({ project: { id: "p1", ...await request.json() } }); }),
    http.post("*/api/v1/projects/p1/archive", ({ request }) => { check(request); return HttpResponse.json({ project: { id: "p1", is_archived: true } }); }),
    http.post("*/api/v1/projects/p1/restore", ({ request }) => { check(request); return HttpResponse.json({ project: { id: "p1", is_archived: false } }); }),
    http.post("*/api/v1/projects/p1/notes", async ({ request }) => { check(request); return HttpResponse.json({ note: { id: "n1", ...await request.json() } }); }),
    http.patch("*/api/v1/projects/p1/notes/n1", async ({ request }) => { check(request); return HttpResponse.json({ note: { id: "n1", ...await request.json() } }); }),
    http.delete("*/api/v1/projects/p1/notes/n1", ({ request }) => { check(request); return new HttpResponse(null, { status: 204 }); }),
  ); await expect(api.createProject({ name: "Проєкт" })).resolves.toMatchObject({ id: "p1" }); await expect(api.updateProject("p1", { name: "Новий" })).resolves.toMatchObject({ name: "Новий" }); await expect(api.updateProjectStatus("p1", "completed")).resolves.toMatchObject({ status: "completed" }); await api.archiveProject("p1"); await api.restoreProject("p1"); await api.createProjectNote("p1", { content: "Текст" }); await api.updateProjectNote("p1", "n1", { content: "Новий текст" }); await expect(api.deleteProjectNote("p1", "n1")).resolves.toBeUndefined(); });
  it("manages practices and stages without delete endpoints", async () => { server.use(csrf, http.get("*/api/v1/project-practices", () => HttpResponse.json({ practices: [{ id: "pr1" }] })), http.post("*/api/v1/project-stages", async ({ request }) => { expect(request.headers.get("x-csrf-token")).toBe("csrf-projects"); return HttpResponse.json({ stage: { id: "s1", ...await request.json() } }); }), http.patch("*/api/v1/project-stages/s1", async ({ request }) => HttpResponse.json({ stage: { id: "s1", ...await request.json() } }))); await expect(catalogs.getCatalog("practices")).resolves.toMatchObject({ items: [{ id: "pr1" }] }); await expect(catalogs.createCatalogItem("stages", { name: "Аналіз" })).resolves.toMatchObject({ id: "s1" }); await expect(catalogs.updateCatalogItem("stages", "s1", { is_active: false })).resolves.toMatchObject({ is_active: false }); });
});
