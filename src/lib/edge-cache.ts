/* Keeps public pages and catalogue reads in Cloudflare's cache close to the visitor, so a click does
   not wait for a new database connection. An entry older than FRESH_MS is still served at once and
   renewed in the background, so an admin edit shows up within a few minutes.
   Only anonymous GETs qualify: every GET server function in the app reads the public catalogue. */

const FRESH_MS = 2 * 60_000;
const KEEP_SECONDS = 24 * 60 * 60;
const STORED_AT = "x-edge-stored";
const NEVER = /^\/(admin|api|unsubscribe|media)(\/|$)/;

// A new build gets its own entries: old HTML points at script files that no longer exist.
declare const __BUILD_ID__: string;

async function cacheKey(request: Request): Promise<Request | null> {
  if (request.method !== "GET" || request.headers.has("authorization")) return null;
  const url = new URL(request.url);
  if (NEVER.test(url.pathname)) return null;
  const isRead = url.pathname.startsWith("/_serverFn/");
  if (!isRead) {
    // Search strings only prefill forms; those pages are rendered per visit.
    if (url.search || !request.headers.get("accept")?.includes("text/html")) return null;
  }
  const variant = isRead
    ? `${request.headers.get("accept") ?? ""}|${request.headers.get("x-tsr-serverfn") ?? ""}`
    : "html";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(url.pathname + url.search + "|" + variant),
  );
  const id = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return new Request(`${url.origin}/__edge/${__BUILD_ID__}/${id}`);
}

function storable(response: Response) {
  return response.status === 200 && !response.headers.has("set-cookie") && response.body !== null;
}

function toStore(response: Response) {
  const copy = new Response(response.body, response);
  copy.headers.set("cache-control", `public, max-age=${KEEP_SECONDS}`);
  copy.headers.set(STORED_AT, String(Date.now()));
  return copy;
}

function toVisitor(response: Response, state: "hit" | "stale" | "miss") {
  const out = new Response(response.body, response);
  out.headers.set("cache-control", "public, max-age=0, must-revalidate");
  out.headers.set("x-edge-cache", state);
  out.headers.delete(STORED_AT);
  return out;
}

export async function withEdgeCache(
  request: Request,
  ctx: ExecutionContext,
  render: (request: Request) => Promise<Response>,
): Promise<Response> {
  const key = await cacheKey(request);
  if (!key) return render(request);
  // The DOM typings do not know about the default cache that Workers provide.
  const cache = (caches as unknown as { default: Cache }).default;

  const stored = await cache.match(key);
  if (stored) {
    const fresh = Date.now() - Number(stored.headers.get(STORED_AT)) < FRESH_MS;
    if (!fresh) {
      ctx.waitUntil(
        render(request)
          .then((r) => (storable(r) ? cache.put(key, toStore(r)) : undefined))
          .catch((error) => console.error("[edge-cache] refresh failed", error)),
      );
    }
    return toVisitor(stored, fresh ? "hit" : "stale");
  }

  const response = await render(request);
  if (!storable(response)) return response;
  ctx.waitUntil(
    cache
      .put(key, toStore(response.clone()))
      .catch((error: unknown) => console.error("[edge-cache] store failed", error)),
  );
  return toVisitor(response, "miss");
}
