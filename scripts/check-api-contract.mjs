/* global process, fetch, AbortSignal, console */

import { readFile } from 'node:fs/promises';
// The standalone Node runner uses a relative import without Vite aliases.
// noinspection ES6PreferShortImport
import { endpoints } from '../src/api/endpoints.js';

const finance = {
  '/payments': ['get', 'post'],
  '/payments/{payment_id}': ['get', 'patch'],
  '/payments/{payment_id}/void': ['post'],
  '/invoices/{invoice_id}/payments': ['get'],
  '/expenses': ['get', 'post'],
  '/expenses/{expense_id}': ['get', 'patch'],
  '/expenses/{expense_id}/void': ['post'],
  '/expense-categories': ['get', 'post'],
  '/expense-categories/{category_id}': ['patch'],
  '/finances/overview': ['get'],
  '/finances/cash-flow': ['get'],
  '/finances/debts': ['get'],
  '/finances/projects/{project_id}': ['get'],
  '/finances/expenses/by-category': ['get'],
};

const reports = Object.fromEntries([
  "/time", "/time/entries", "/employees", "/projects", "/events", "/leads", "/finances",
  "/time/export", "/employees/export", "/projects/export", "/events/export",
  "/leads/export", "/finances/export", "/employees/{user_id}", "/projects/{project_id}",
  "/projects/{project_id}/client-report", "/projects/{project_id}/client-report/export",
].map((path) => [`/reports${path}`, ["get"]]));

const transport = {
  ...Object.fromEntries(Object.entries(endpoints.auth).map(([name, path]) => [
    path, [name === "me" || name === "csrf" || name === "sessions" ? "get" : "post"],
  ])),
  "/auth/sessions/{session_id}": ["delete"],
  "/imports": ["get"],
  ...Object.fromEntries(["clients", "projects", "tasks-events", "activities"]
    .map((kind) => [`/imports/${kind}`, ["post"]])),
  "/imports/{batch_id}": ["get"],
  ...Object.fromEntries(["preview", "statistics", "candidates", "progress", "report"]
    .map((view) => [`/imports/{batch_id}/${view}`, ["get"]])),
  "/imports/{batch_id}/confirm": ["post"],
  "/imports/{batch_id}/execute": ["post"],
};

async function load(source) {
  const document = /^https?:\/\//.test(source)
    ? await fetch(source, { signal: AbortSignal.timeout(10000) }).then(response => {
      if (!response.ok) throw new Error(`OpenAPI HTTP ${response.status}`);
      return response.json();
    })
    : JSON.parse(await readFile(source, 'utf8'));
  if (!document.openapi || !document.paths) throw new Error(`Invalid OpenAPI document: ${source}`);
  return document;
}

function verify(document, required) {
  for (const [path, methods] of Object.entries(required)) {
    for (const method of methods) {
      const operation = document.paths[`/api/v1${path}`]?.[method];
      console.log(`${operation ? 'FOUND' : 'MISSING'} ${method.toUpperCase()} /api/v1${path}`);
      if (!operation) process.exitCode = 1;
    }
  }
}

function verifyImportProgress(document) {
  const fields = document.components?.schemas?.ImportProgress?.properties;
  for (const [field, type] of Object.entries({
    revision: "integer", total_rows: "integer", processed: "integer", created: "integer",
    skipped: "integer", errors: "integer", remaining: "integer", can_execute: "boolean",
    requires_confirmation: "boolean",
  })) {
    if (fields?.[field]?.type !== type) throw new Error(`Unexpected ImportProgress.${field}`);
  }
  if (!fields?.active_until || !fields?.status) throw new Error("Incomplete ImportProgress schema");
}

try {
  const vps = await load('docs/backend-vps-contract.json');
  const vpsOperations = Object.fromEntries(Object.entries(vps.paths)
    .map(([path, methods]) => [path.slice('/api/v1'.length), Object.keys(methods)]));
  const source = process.argv[2];
  if (source) {
    const document = await load(source);
    verify(document, { ...finance, ...reports, ...vpsOperations });
    verifyImportProgress(document);
  } else {
    const [financeDocument, reportsDocument] = await Promise.all([
      load('docs/stage-11.1-finance-openapi.json'),
      load('docs/stage-10.1-reports-openapi.json'),
    ]);
    verify(financeDocument, finance);
    verify(reportsDocument, reports);
    verify(vps, transport);
    verifyImportProgress(vps);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
