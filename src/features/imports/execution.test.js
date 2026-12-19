import { beforeEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import { runImport } from "./execution";
import { batchId, completed, confirmed } from "./fixtures";

const url = `*/api/v1/imports/${batchId}`;
beforeEach(() => server.use(http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "test" }))));

function run(initial = confirmed, pause) {
  return runImport(batchId, initial, { signal: new AbortController().signal, onProgress: vi.fn(), pause });
}

it("processes slices sequentially and sends each returned revision", async () => {
  const revisions = [];
  server.use(http.post(`${url}/execute`, async ({ request }) => {
    revisions.push((await request.json()).expected_revision);
    if (revisions.length === 1) return HttpResponse.json({ ...confirmed, revision: 2, status: "importing", remaining: 19 }, { status: 202 });
    return HttpResponse.json(completed);
  }));
  await expect(run()).resolves.toEqual({});
  expect(revisions).toEqual([1, 2]);
});

it("uses server progress across differently sized slices without reloading the batch", async () => {
  const remaining = [250, 73, 0];
  const initial = { ...confirmed, revision: 1, total_rows: 500, remaining: 500, skipped: 0 };
  const revisions = [];
  const onProgress = vi.fn();
  server.use(http.post(`${url}/execute`, async ({ request }) => {
    revisions.push((await request.json()).expected_revision);
    const remainingRows = remaining[revisions.length - 1];
    return HttpResponse.json({
      ...initial, status: remainingRows ? "importing" : "completed",
      revision: revisions.length + 1, processed: 500 - remainingRows, created: 500 - remainingRows,
      remaining: remainingRows, can_execute: Boolean(remainingRows),
    }, { status: remainingRows ? 202 : 200 });
  }));
  await runImport(batchId, initial, { signal: new AbortController().signal, onProgress });
  expect(revisions).toEqual([1, 2, 3]);
  expect(onProgress.mock.calls.map(([progress]) => progress.processed)).toEqual([250, 427, 500]);
});

it("reads progress after an ambiguous network failure and allows a deliberate resume", async () => {
  const calls = [];
  const recovered = { ...confirmed, revision: 2, status: "importing", remaining: 19 };
  server.use(
    http.post(`${url}/execute`, async ({ request }) => {
      const revision = (await request.json()).expected_revision;
      calls.push(`POST ${revision}`);
      return revision === 1 ? HttpResponse.error() : HttpResponse.json(completed);
    }),
    http.get(`${url}/progress`, () => { calls.push("GET"); return HttpResponse.json(recovered); }),
  );
  expect(await run()).toEqual({ paused: true, conflict: false });
  expect(calls).toEqual(["POST 1", "GET"]);
  await run(recovered);
  expect(calls).toEqual(["POST 1", "GET", "POST 2"]);
});

it("waits for the lease and stops at needs_mapping", async () => {
  const pause = vi.fn();
  const seen = [];
  server.use(
    http.get(`${url}/progress`, () => { seen.push("GET"); return HttpResponse.json({ ...confirmed, revision: 2 }); }),
    http.post(`${url}/execute`, async ({ request }) => {
      seen.push((await request.json()).expected_revision);
      return HttpResponse.json({ ...confirmed, status: "needs_mapping", can_execute: false, requires_confirmation: true });
    }),
  );
  await run({ ...confirmed, can_execute: false, active_until: new Date(Date.now() + 15_000).toISOString() }, pause);
  expect(pause).toHaveBeenCalledTimes(1);
  expect(seen).toEqual(["GET", 2]);
});

it("does not start an unconfirmed batch", async () => {
  const execute = vi.fn();
  server.use(http.post(`${url}/execute`, () => { execute(); return HttpResponse.json(completed); }));
  await run({ ...confirmed, status: "needs_mapping", requires_confirmation: true });
  expect(execute).not.toHaveBeenCalled();
});

it("prevents a second loop while a request for the same batch is pending", async () => {
  let beginRequest;
  let finishRequest;
  const started = new Promise((resolve) => { beginRequest = resolve; });
  const release = new Promise((resolve) => { finishRequest = resolve; });
  const execute = vi.fn();
  server.use(http.post(`${url}/execute`, async () => {
    execute();
    beginRequest();
    await release;
    return HttpResponse.json(completed);
  }));

  const first = run();
  await started;
  try {
    await expect(run()).resolves.toEqual({ paused: true });
    expect(execute).toHaveBeenCalledTimes(1);
  } finally {
    finishRequest();
    await first;
  }
});

it("recovers an activities loop from a committed request with a lost response", async () => {
  const calls = [];
  server.use(
    http.post(`${url}/execute`, async ({ request }) => {
      const revision = (await request.json()).expected_revision;
      calls.push(`POST ${revision}`);
      return revision === 1 ? HttpResponse.error() : HttpResponse.json(completed);
    }),
    http.get(`${url}/progress`, () => {
      calls.push("GET");
      return HttpResponse.json({ ...confirmed, revision: 2, status: "importing" });
    }),
  );
  await expect(runImport(batchId, confirmed, {
    signal: new AbortController().signal, onProgress: vi.fn(), pause: vi.fn(), recover: true,
  })).resolves.toEqual({});
  expect(calls).toEqual(["POST 1", "GET", "POST 2"]);
});

it("stops an activities loop when no lease is active and the server denies execution", async () => {
  const execute = vi.fn();
  server.use(http.post(`${url}/execute`, execute));
  await runImport(batchId, { ...confirmed, can_execute: false, active_until: null }, {
    signal: new AbortController().signal, onProgress: vi.fn(), pause: vi.fn(), recover: true,
  });
  expect(execute).not.toHaveBeenCalled();
});
