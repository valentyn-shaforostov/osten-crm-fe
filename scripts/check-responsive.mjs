/* global console, document, getComputedStyle, innerHeight, innerWidth, process, URL */
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { projectId, reports } from "../src/features/reports/__tests__/fixtures.js";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.OSTEN_PLAYWRIGHT || "playwright");
const base = process.env.OSTEN_PREVIEW_URL || "http://127.0.0.1:4180";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname), "Use a local Vite preview.");
const engine = process.env.OSTEN_WEBKIT ? webkit : chromium;
const permissions = [
  'users.view', 'users.create', 'roles.manage', 'clients.view', 'clients.create',
  'leads.view', 'leads.create', 'leads.manage_catalogs', 'projects.view', 'projects.create', 'projects.manage_catalogs',
  'tasks.view', 'tasks.create', 'tasks.update', 'tasks.track_time', 'events.view', 'events.create', 'events.update',
  'events.reschedule', 'events.manage_catalogs', 'invoices.manage', 'finances.company.view', 'payments.view',
  'expenses.company.view', 'expenses.project.view', 'finances.debts.view', 'expense_categories.view', 'expense_categories.manage',
  'reports.time.view_own', 'reports.projects.view', 'reports.finances.view', 'reports.employees.view', 'reports.events.view', 'reports.leads.view',
];
const id = '11111111-1111-4111-8111-111111111111';
const entry = { id, name: 'Довга назва юридичного проєкту для перевірки перенесення', title: 'Перевірка роботи календаря та карток на вузьких екранах', first_name: 'Олена', last_name: 'Тестова', email: 'olena@example.test', task_number: 'TASK-1000', project_number: 'PR-1000', amount: '1234567.89', total_amount: '1234567.89', currency: 'UAH', status: 'active', starts_at: '2026-11-30T10:00:00Z', due_at: '2026-11-30T13:00:00Z' };
const example = { ...entry, client: { id, name: 'Юридична компанія з довгою назвою' }, manager: entry, project: entry, user: entry };
const list = items => ({ items, total: items.length, page: 1, page_size: 20 });
const pages = ['/', '/clients', '/leads', '/leads?layout=table', '/projects', '/tasks', '/tasks?layout=table', '/events', '/calendar?date=2026-11-30&view=month', '/activities', '/finances/overview', '/finances/payments', '/finances/expenses', '/finances/debts', '/invoices', '/reports/time', '/reports/projects', '/reports/projects/' + projectId, '/reports/employees', '/reports/events', '/reports/leads', '/reports/finances', '/users', '/settings/roles', '/settings/leads', '/settings/projects', '/settings/events/types', '/settings/invoices', '/settings/expense-categories', '/settings/security', ...['clients','leads','projects','tasks','events','users','settings/roles'].map(path => '/' + path + '/' + id), '/login', '/forgot-password', '/reset-password?token=test', '/accept-invitation?token=test'];
const requestedSizes = [[320,568],[360,800],[375,812],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[568,320],[844,390]];
const sizes = process.env.OSTEN_INTERACTIONS_ONLY
  ? []
  : requestedSizes.filter(([width]) => !process.env.OSTEN_WIDTH || width === Number(process.env.OSTEN_WIDTH));
async function fixtureContext(browser) {
  const context = await browser.newContext({ hasTouch: true });
  const access = { allowed: permissions };
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === new URL(base).origin ? route.continue() : route.abort();
  });
  await context.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api(?:\/v1)?/, '');
    let json = list([]);
    if (path === '/auth/me') {
      if (!access.allowed) return route.fulfill({ status: 401, json: {} });
      json = {...entry, permissions: access.allowed };
    } else if (path === '/auth/csrf') json = { csrf_token: 'test' };
    else if (path.endsWith('unread-count')) json = { count: 1 };
    else if (path === '/notifications') json = list([{ id, title: 'Нове сповіщення', message: example.title, created_at: example.starts_at, is_read: false }]);
    else if (path === '/dashboard') json = { widgets: [{ code:'my_tasks_today' }, {code:'weekly_calendar'}] };
    else if (path.includes('/dashboard/widgets/weekly_calendar')) json = { days: [{ date:'2026-11-30', entries: [example] }] };
    else if (path.startsWith('/dashboard/widgets/')) json = list([example]);
    else if (path.startsWith('/reports/')) json = reports[path.slice('/reports/'.length)] || json;
    else if (path === '/finances/expenses/by-category') json = {
      by_currency: [{ currency: 'UAH', items: [{ category_id: id, category_name: entry.name, amount: '1234567.89', expenses_count: 1 }] }],
    };
    else if (path === '/finances/overview' || path === '/finances/cash-flow') json = { by_currency: [] };
    else if (path === '/finances/debts') json = { ...list([{ ...example, invoice_id: id, invoice_number: 'INV-MOBILE', invoice_amount: '1234567.89' }]), totals_by_currency: [] };
    else if (path === '/calendar') json = list([{...example, entity_type:'event'}, {...example, entity_type:'task'}]);
    else if (/^\/(clients|leads|projects|tasks|events|users|roles|invoices|payments|expenses|expense-categories|event-types|activities)$/.test(path)) json = list([example]);
    else if (path.endsWith('/' + id)) json = example;
    else if (path === '/auth/sessions') json = [];
    await route.fulfill({json});
  });
  return { context, access };
}

async function measureViewport(browser, width, height) {
  const { context, access } = await fixtureContext(browser);
  try {
    const page = await context.newPage();
    const failures = [], errors = [], results = [];
    page.on("pageerror", (error) => errors.push([page.url(), error.message]));
    await page.setViewportSize({ width, height });
    console.log("Viewport", width, height);
    for (const path of pages) {
      access.allowed = /^\/(login|forgot-password|reset-password|accept-invitation)/.test(path) ? null : permissions;
      await page.goto(base + path, { waitUntil: "domcontentloaded" });
      await page.locator("h1").first().waitFor({ timeout: 5000 }).catch(() => {});
      await page.waitForFunction(() => !document.body.innerText.includes("Завантажуємо"), undefined, { timeout: 1500 }).catch(() => {});
      const result = await page.evaluate(() => ({
        title: document.querySelector("h1")?.innerText,
        error: document.body.innerText.includes("Unexpected Application Error") ? document.body.innerText.slice(0, 360) : undefined,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        outside: [...document.querySelectorAll("main *")].filter((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width && rect.right > innerWidth + 1 &&
            !element.parentElement?.closest(".overflow-x-auto,.table-scroll,.overflow-hidden,.overflow-auto");
        }).slice(0, 5).map((element) => element.className?.baseVal ?? element.className),
      }));
      const measurement = { path, width, height, ...result };
      results.push(measurement);
      if (result.overflow > 0 || result.error || !result.title) failures.push(measurement);
    }
    return { results, failures, errors };
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await engine.launch({ headless: true, executablePath: process.env.OSTEN_BROWSER_EXECUTABLE });
  try {
    const measurements = [];
    for (let index = 0; index < sizes.length; index += 3) {
      const batch = sizes.slice(index, index + 3);
      measurements.push(...await Promise.all(batch.map(([width, height]) => measureViewport(browser, width, height))));
    }
    const results = measurements.flatMap((value) => value.results);
    const failures = measurements.flatMap((value) => value.failures);
    const errors = measurements.flatMap((value) => value.errors);
    if (process.env.OSTEN_QA_OUTPUT) writeFileSync(process.env.OSTEN_QA_OUTPUT, JSON.stringify({ results, failures, errors }, null, 2));
    console.log(JSON.stringify({ total: results.length, missingHeadings: results.filter(r=>!r.title).length, failures, errors: [...new Map(errors.map(e=>[e.join(), e])).values()] },null,2));
    assert.deepEqual(failures, []);
    assert.deepEqual(errors, []);
    const { context, access } = await fixtureContext(browser);
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    await page.setViewportSize({width:320,height:568});
    await page.goto(base + '/projects');
    const opener = page.getByRole('button',{name:'Відкрити меню'});
    await opener.click();
    await page.getByRole('dialog',{name:'Меню CRM'}).waitFor();
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'hidden');
    await page.keyboard.press('Escape');
    assert.equal(await opener.evaluate(el => el === document.activeElement), true);
    await opener.click();
    await page.getByRole('navigation',{name:'Основна навігація'}).getByRole('link',{name:'Клієнти', exact:true}).click();
    await page.waitForURL('**/clients');
    await page.getByRole("heading", { name: "Клієнти", exact: true }).waitFor();
    assert.equal(await page.getByRole('dialog').count(),0);
    await page.getByRole("table").waitFor();
    const card = page.locator("tbody tr").filter({ hasText: entry.name }).first();
    await page.waitForFunction(() => Array.from(document.querySelectorAll(".data-table tbody tr"))
      .some((row) => getComputedStyle(row).display === "grid"));
    await card.getByRole("link", { name: "Відкрити" }).waitFor();
    await page.getByRole('button',{name:/Додати клієнта|Створити клієнта/}).first().click({timeout:4500});
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const dimensions = await dialog.evaluate(el => ({w:el.offsetWidth,h:el.offsetHeight, sh:el.querySelector('.dialog-body').scrollHeight,ch:el.querySelector('.dialog-body').clientHeight}));
    assert.equal(dimensions.w,320);
    assert.ok(dimensions.h<=568);
    assert.ok(dimensions.sh > dimensions.ch);
    if (process.env.OSTEN_QA_SCREENSHOTS) await page.screenshot({ path: join(process.env.OSTEN_QA_SCREENSHOTS, "client-form.png") });
    const clientName = dialog.getByRole("textbox", { name: /Найменування/ });
    await clientName.fill("Незбережена чернетка");
    assert.equal(await clientName.evaluate((input) => getComputedStyle(input).fontSize), "16px");
    await page.setViewportSize({ width: 320, height: 350 });
    await page.waitForFunction(() => document.activeElement?.getBoundingClientRect().bottom <= innerHeight);
    await page.setViewportSize({ width: 320, height: 568 });
    page.once("dialog", (confirm) => confirm.dismiss());
    await page.keyboard.press("Escape");
    assert.equal(await clientName.inputValue(), "Незбережена чернетка");
    page.once("dialog", (confirm) => confirm.accept());
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: "hidden" });
    await page.goto(base+'/calendar?date=2026-11-30&view=month');
    const agendaItem = page.getByRole('button',{name:/Перевірка роботи календаря/}).first();
    await agendaItem.waitFor();
    if (process.env.OSTEN_QA_SCREENSHOTS) await page.screenshot({ path: join(process.env.OSTEN_QA_SCREENSHOTS, "calendar.png") });
    await agendaItem.click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole("button", { name: "Фільтри" }).click();
    await page.getByRole("dialog", { name: "Фільтри календаря" }).waitFor();
    await page.getByRole("button", { name: "Проєкти", exact: true }).click();
    await page.getByRole("button", { name: entry.name, exact: true }).waitFor();
    await page.getByRole("button", { name: "Готово" }).click();
    await page.getByRole("button", { name: "Створити подію" }).click();
    await page.getByRole("dialog", { name: "Створення події" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole('button',{name:/^Сповіщення/}).click();
    await page.getByText('Нове сповіщення').waitFor();
    await page.keyboard.press('Escape');
    await page.goto(base + "/invoices");
    const scrollingTable = page.locator(".table-scroll").first();
    await scrollingTable.waitFor();
    assert.ok(await scrollingTable.evaluate((element) => element.scrollWidth > element.clientWidth));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await page.getByRole("button", { name: "Додаткові дії рахунку" }).first().click();
    const menu = page.getByRole("menu", { name: "Дії з рахунком" });
    await menu.getByRole("menuitem", { name: "Історія платежів" }).waitFor();
    assert.ok(await menu.evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
    }));
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(base + "/projects");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("tbody tr") || document.body).display === "table-row");
    await page.setViewportSize({ width: 320, height: 568 });
    access.allowed = ['clients.view'];
    await page.goto(base+'/clients');
    await opener.click();
    const nav = page.getByRole('navigation',{name:'Основна навігація'});
    assert.equal(await nav.getByRole('link',{name:'Календар'}).count(),0);
    assert.equal(await nav.getByRole('link',{name:'Клієнти', exact:true}).getAttribute('aria-current'),'page');
    await page.goto(base+'/projects');
    await page.waitForURL('**/forbidden');
    console.log('Interaction assertions passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
