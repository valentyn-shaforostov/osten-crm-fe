/* global Buffer, console, document, innerHeight, innerWidth, process, URL */
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
// The standalone Node runner uses a relative path instead of Vite's alias.
// noinspection ES6PreferShortImport
import { batch, batchId, completed, confirmed, group, outcome, preparedRow, row, statistics, targetId } from "../src/features/imports/fixtures.js";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.OSTEN_PLAYWRIGHT || "playwright");
const base = new URL(process.env.OSTEN_PREVIEW_URL || "http://127.0.0.1:4180");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const screenshots = process.env.OSTEN_SCREENSHOTS || "/tmp/osten-import-responsive";
const tagRow = { ...row, excel_row: 9, blocking_issues: [{ code: "tag_unmatched", column: "Теги" }] };
const tagGroup = { ...group, field: "tag", target_id: null, source_value: tagRow.source_values["Теги"],
  source_practice: tagRow.source_values["Практика"], row_count: 1, candidates: [], candidate_count: 0 };
mkdirSync(screenshots, { recursive: true });

const isWebKit = Boolean(process.env.OSTEN_WEBKIT);
const browser = isWebKit ? await webkit.launch() : await chromium.launch({ executablePath: process.env.OSTEN_CHROMIUM });
try {
  for (const [width, height] of [[320, 568], [375, 812], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900]]) {
    const context = await browser.newContext({
      viewport: { width, height }, isMobile: width < 1024, hasTouch: width < 1024,
    });
    let progress = { ...confirmed, status: "needs_mapping", can_execute: false, requires_confirmation: true };
    let responseStatus = 201;
    let currentBatch = { ...batch, filename: "Історичні проєкти · навчальний приклад.xlsx" };
    const items = (rows, total = rows.length) => ({ items: rows, total, page: 1, page_size: 20 });
    await context.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== base.origin) return route.abort();
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const endpoint = url.pathname.replace(/^\/api(?:\/v1)?/, "");
      let json;
      if (endpoint === "/auth/me") json = {
        id: batch.owner_id, first_name: "Олена", last_name: "Тестова", email: "test@example.test",
        permissions: ["imports.projects.prepare", "imports.projects.execute", "projects.view", "projects.create", "clients.create", "clients.view", "users.view"],
      };
      else if (endpoint === "/auth/csrf") json = { csrf_token: "browser-fixture" };
      else if (endpoint.endsWith("/unread-count")) json = { count: 0 };
      else if (endpoint === "/imports/projects" && request.method() === "POST") {
        assert.deepEqual([...request.postDataBuffer()], [80, 75, 3, 4]);
        assert.equal(request.headers()["x-csrf-token"], "browser-fixture");
        assert.equal(request.headers()["x-import-filename"], encodeURIComponent("Синтетична книга.xlsx"));
        return route.fulfill({ status: responseStatus, json: currentBatch });
      } else if (endpoint === "/imports") json = items([currentBatch]);
      else if (endpoint === `/imports/${batchId}`) json = currentBatch;
      else if (endpoint.endsWith("/statistics")) json = statistics;
      else if (endpoint.endsWith("/progress")) json = progress;
      else if (endpoint.endsWith("/preview")) {
        const status = url.searchParams.get("status");
        const data = [tagRow, preparedRow];
        json = items(status ? data.filter((row) => row.status === status) : data);
      } else if (endpoint.endsWith("/candidates")) {
        json = { ...items(url.searchParams.get("field") === "tag" ? [tagGroup] : [group, tagGroup]), revision: currentBatch.revision };
      } else if (request.method() === "GET" && endpoint === `/users/${targetId}`) {
        json = { id: targetId, first_name: "Олена", last_name: "Тестова" };
      } else if (request.method() === "GET" && endpoint === `/clients/${targetId}`) {
        json = { id: targetId, name: "ТОВ «Навчальна картка»" };
      }
      else if (endpoint.endsWith("/report")) json = { ...items(url.searchParams.get("status") ? [] : [outcome]), progress: completed };
      else if (request.method() === "GET" && !endpoint.startsWith("/imports")) json = items([]);
      else return route.fulfill({ status: 500, json: {} });
      return route.fulfill({ json });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    page.on("pageerror", (error) => console.error(error));
    const home = new URL("/settings/imports", base).href;
    const url = `${home}/${batchId}`;
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const check = async (label) => {
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(dimensions.document <= dimensions.viewport + 1, `${width}px ${label}: ${JSON.stringify(dimensions)}`);
    };
    await page.goto(home);
    await btn("Імпортувати проєкти").click();
    await check("upload");
    const file = { name: "Синтетична книга.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from([80, 75, 3, 4]) };
    await page.locator("input[type=file]").setInputFiles(file);
    await btn("Завантажити XLSX").click();
    await page.getByText(/Книгу завантажено. Сервер виконав/).waitFor();
    await btn("Деталі").first().waitFor();
    await check("preview");
    const table = page.getByRole("region", { name: "Попередній перегляд проєктів" });
    if (width >= 1024) await table.waitFor();
    else await page.getByRole("list", { name: "Попередній перегляд проєктів" }).waitFor();
    if (!isWebKit && width === 1440) await page.screenshot({ path: `${screenshots}/desktop-preview.png`, fullPage: true });
    if (!isWebKit && width === 390) await page.screenshot({ path: `${screenshots}/mobile-preview.png`, fullPage: true });
    await btn("Деталі").first().click();
    await check("details");
    await btn("Редагувати").click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.ok(await dialog.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight + 1;
    }), `Dialog overflows at ${width}px`);
    await check("override");
    await dialog.getByRole("button", { name: "Закрити", exact: true }).last().click();
    await btn("Групові зіставлення").click();
    await page.getByText("Неоднозначний збіг · знайдено 2", { exact: true }).waitFor().catch(async (error) => {
      console.error(page.url(), await page.locator("main").innerText());
      throw error;
    });
    await check("mappings");
    if (!isWebKit && width === 390) await page.screenshot({ path: `${screenshots}/mobile-mapping.png`, fullPage: true });
    await btn("Невирішені теги").click();
    await btn("Імпортувати без тегу").waitFor();
    await page.getByText("Переглянути пов’язані проєкти", { exact: true }).click();
    await btn(`9 · ${tagRow.draft.name}`).waitFor();
    await check("tag exceptions");
    if (!isWebKit && [390, 1440].includes(width)) await page.screenshot({ path: `${screenshots}/tags-${width}.png`, fullPage: true });
    await page.getByText("Параметри імпорту", { exact: true }).click();
    await page.getByLabel("Оплачуваність").waitFor();
    await check("rules");
    currentBatch = { ...currentBatch, status: "ready", revision: 2 };
    progress = { ...progress, status: "ready", revision: 2 };
    await page.goto(`${url}?step=confirm`);
    await btn("Підтвердити та імпортувати").click();
    await page.getByRole("dialog").waitFor();
    await check("confirmation modal");
    await btn("Повернутися до перевірки").click();
    await check("confirm");
    progress = { ...confirmed, status: "importing", revision: 2, created: 5, remaining: 19 };
    await page.goto(`${url}?step=progress`);
    await btn("Продовжити").waitFor();
    await check("progress");
    progress = { ...completed, revision: 2 };
    await page.goto(`${url}?step=report`);
    await page.getByRole("link", { name: "Відкрити проєкт" }).filter({ visible: true }).waitFor();
    await check("report");
    responseStatus = 200;
    await page.goto(home);
    await btn("Імпортувати проєкти").click();
    await page.locator("input[type=file]").setInputFiles(file);
    await btn("Завантажити XLSX").click();
    await page.getByText("Цю книгу вже завантажено. Відкрито наявну партію.").waitFor();
    await context.close();
    console.log(`${isWebKit ? "WebKit" : "Chromium"} ${width}px: upload, preview, override, mappings, tag exceptions, rules, confirm, progress, report`);
  }
} finally {
  await browser.close();
}
