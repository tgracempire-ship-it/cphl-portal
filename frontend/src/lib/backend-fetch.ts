/**
 * Render Free instances spin down after ~15 minutes of inactivity and can take
 * 45–65 seconds to wake up. We use a 75s per-attempt timeout and allow a single
 * retry ONLY for idempotent GET/HEAD requests on transient cold-start errors
 * (network error or HTTP 502/503/504). Mutations (POST/PUT/PATCH/DELETE) are
 * NEVER retried automatically so duplicate records cannot be created.
 */
export const BACKEND_COLD_START_TIMEOUT_MS = 75_000;
export const COLD_START_RETRY_DELAY_MS = 2_500;

export function isIdempotentMethod(method = "GET"): boolean {
  const normalized = method.toUpperCase();
  return normalized === "GET" || normalized === "HEAD";
}

export function isTransientColdStartStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export interface BackendFetchDeps {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  retryDelayMs?: number;
}

export async function fetchBackendWithColdStart(
  input: URL | string,
  init: RequestInit & { duplex?: "half" } = {},
  deps: BackendFetchDeps = {},
): Promise<Response> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const sleep =
    deps.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const timeoutMs = deps.timeoutMs ?? BACKEND_COLD_START_TIMEOUT_MS;
  const retryDelayMs = deps.retryDelayMs ?? COLD_START_RETRY_DELAY_MS;

  const method = (init.method ?? "GET").toUpperCase();
  const maxAttempts = isIdempotentMethod(method) ? 2 : 1;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetchImpl(input, {
        ...init,
        method,
        signal: init.signal ?? AbortSignal.timeout(timeoutMs),
      });

      if (
        attempt < maxAttempts &&
        isTransientColdStartStatus(response.status)
      ) {
        await sleep(retryDelayMs);
        continue;
      }

      return response;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await sleep(retryDelayMs);
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Backend request failed");
}
