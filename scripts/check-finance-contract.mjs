/* global process, fetch, AbortSignal, console */

import { readFile } from 'node:fs/promises';

const required = {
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

try {
  const source = process.argv[2] || 'http://localhost:8000/openapi.json';
  const document = /^https?:\/\//.test(source)
    ? await fetch(source, { signal: AbortSignal.timeout(10000) }).then(response => {
      if (!response.ok) throw new Error(`OpenAPI HTTP ${response.status}`);
      return response.json();
    })
    : JSON.parse(await readFile(source, 'utf8'));
  if (!document.openapi || !document.paths) {
    console.error('Cannot verify finance contract: Invalid OpenAPI document');
    process.exitCode = 1;
  } else {
  let missing = 0;
  for (const [path, methods] of Object.entries(required)) {
    for (const method of methods) {
      const operation = document.paths[`/api/v1${path}`]?.[method];
      console.log(`${operation ? 'FOUND' : 'MISSING'} ${method.toUpperCase()} /api/v1${path}`);
      if (!operation) missing++;
    }
  }
  console.log('Endpoint presence does not verify schemas, permissions, CSRF, idempotency or live integration.');
  if (missing) process.exitCode = 1;
  }
} catch (error) {
  console.error(`Cannot verify finance contract: ${error.message}`);
  process.exitCode = 1;
}
