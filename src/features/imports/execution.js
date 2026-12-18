import { readImport, writeImport } from "./api";

const wait = (ms, signal) => new Promise((resolve) => {
  function done() {
    clearTimeout(timer);
    signal.removeEventListener("abort", done);
    resolve();
  }
  const timer = setTimeout(done, ms);
  signal.addEventListener("abort", done, { once: true });
  if (signal.aborted) done();
});

const activeBatches = new Set();

export async function runImport(id, initial, options) {
  if (activeBatches.has(id)) return { paused: true };
  activeBatches.add(id);
  try {
    return await runSlices(id, initial, options);
  } finally {
    activeBatches.delete(id);
  }
}

async function runSlices(id, initial, { signal, onProgress, pause = wait, recover = false, maxRequests = 1550 }) {
  let progress = initial;
  let leaseChecks = 0;
  let failures = 0;
  for (let requests = 0; requests < maxRequests && !signal.aborted; requests += 1) {
    if (progress.active_until && ["confirmed", "importing"].includes(progress.status)) {
      if (leaseChecks >= 2) return { paused: true };
      leaseChecks += 1;
      const remaining = Date.parse(progress.active_until) - Date.now();
      await pause(Math.min(15_500, Math.max(500, remaining + 250)), signal);
      if (signal.aborted) return {};
      progress = await readImport(id, "progress", undefined, signal);
      if (!signal.aborted) onProgress(progress);
      continue;
    }
    if (progress.requires_confirmation || !["confirmed", "importing"].includes(progress.status)) return {};
    if (!progress.can_execute) {
      if (recover) return { paused: true };
      if (leaseChecks >= 2) return { paused: true };
      leaseChecks += 1;
      await pause(leaseChecks * 1000, signal);
      if (signal.aborted) return {};
      progress = await readImport(id, "progress", undefined, signal);
      if (!signal.aborted) onProgress(progress);
      continue;
    }
    leaseChecks = 0;
    let result;
    try {
      result = await writeImport(id, "execute", progress.revision);
    } catch (error) {
      if (signal.aborted) return {};
      if (![0, 409, 429, 500, 502, 503, 504].includes(error.status)) throw error;
      failures += 1;
      // A lost response can follow a committed slice. Reconcile with the server before retrying.
      for (let attempt = 0; attempt < 3 && !signal.aborted; attempt += 1) {
        if (attempt || (recover && error.status !== 409)) await pause(500 * 2 ** (attempt + failures - 1), signal);
        if (signal.aborted) break;
        try {
          progress = await readImport(id, "progress", undefined, signal);
          if (!signal.aborted) onProgress(progress);
          break;
        } catch (readError) {
          if (signal.aborted) break;
          if (attempt === 2 || ![0, 429, 500, 502, 503, 504].includes(readError.status)) throw readError;
        }
      }
      if (recover && error.status !== 409 && failures < 3) continue;
      return { paused: !signal.aborted, conflict: error.status === 409 };
    }
    if (signal.aborted) return {};
    failures = 0;
    const previous = progress;
    progress = result.data;
    onProgress(progress);
    if (result.status !== 202 && !recover) return {};
    if (progress.requires_confirmation || !["confirmed", "importing"].includes(progress.status)) return {};
    if (!progress.active_until && !progress.can_execute) continue;
    if (!progress.active_until && progress.remaining >= previous.remaining && progress.revision === previous.revision) return { paused: true };
  }
  return { paused: !signal.aborted };
}
