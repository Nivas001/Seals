import {dispatch} from "./lib/mailer.server";
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { runWithDb } from "@/lib/db";
import { withEdgeCache } from "@/lib/edge-cache";

type ServerEntry = {
  fetch: (request: Request) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (module) => (module.default ?? module) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async scheduled(_event, env) { await runWithDb(env.DATABASE_URL,dispatch); },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === "aarrkkaa.com") {
      url.hostname = "www.aarrkkaa.com";
      return Response.redirect(url, 308);
    }

    return await withEdgeCache(request, ctx, (req) =>
      runWithDb(env.DATABASE_URL, async () => {
        try {
          const handler = await getServerEntry();
          const response = await handler.fetch(req);
          return await normalizeCatastrophicSsrResponse(response);
        } catch (error) {
          console.error(error);
          return new Response(renderErrorPage(), {
            status: 500,
            headers: { "content-type": "text/html; charset=utf-8" },
          });
        }
      }),
    );
  },
} satisfies ExportedHandler<Cloudflare.Env>;
