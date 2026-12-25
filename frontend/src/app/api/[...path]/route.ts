import { backendOrigin } from "@/lib/backend-origin";
import { fetchBackendWithColdStart } from "@/lib/backend-fetch";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/** Same-origin gateway: keeps session cookies and file streams on the frontend origin. */
async function proxy(request: Request) {
  try {
    const incoming = new URL(request.url);
    const target = new URL(backendOrigin());
    target.pathname = incoming.pathname;
    target.search = incoming.search;
    const headers = new Headers();
    for (const name of [
      "content-type",
      "accept",
      "cookie",
      "range",
      "if-none-match",
      "if-modified-since",
    ]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    headers.set("accept-encoding", "identity");
    const options: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers,
      cache: "no-store",
      redirect: "manual",
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      options.body = request.body;
      options.duplex = "half";
    }
    const upstream = await fetchBackendWithColdStart(target, options);
    const outgoing = new Headers(upstream.headers);
    for (const name of [
      "content-length",
      "content-encoding",
      "transfer-encoding",
      "connection",
      "set-cookie",
    ])
      outgoing.delete(name);
    for (const cookie of upstream.headers.getSetCookie())
      outgoing.append("set-cookie", cookie);
    outgoing.set("cache-control", "private, no-store");
    return new Response(upstream.body, {
      status: upstream.status,
      headers: outgoing,
    });
  } catch {
    return Response.json(
      {
        error:
          "The backend service is waking up from idle or temporarily unavailable. Please wait a moment and try again.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
export {
  proxy as GET,
  proxy as POST,
  proxy as PUT,
  proxy as PATCH,
  proxy as DELETE,
  proxy as HEAD,
  proxy as OPTIONS,
};
