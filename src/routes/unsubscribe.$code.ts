import { createFileRoute } from "@tanstack/react-router";
import { db } from "@/lib/db";
import { z } from "zod";
export const Route = createFileRoute("/unsubscribe/$code")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          '<!doctype html><meta name="viewport" content="width=device-width"><title>AARRKKAA</title><main style="max-width:480px;margin:15vh auto;font:18px system-ui"><h1>AARRKKAA</h1><form method="post"><button style="font:inherit;padding:14px">Unsubscribe from newsletters</button></form></main>',
          { headers: { "Content-Type": "text/html", "Referrer-Policy": "no-referrer" } },
        ),
      POST: async ({ params }) => {
        if (!z.string().uuid().safeParse(params.code).success)
          return new Response("Invalid link", { status: 400 });
        await db.subscriber.updateMany({
          where: { optOut: params.code, unsubscribedAt: null },
          data: { unsubscribedAt: new Date() },
        });
        return new Response("You have been unsubscribed from AARRKKAA newsletters.");
      },
    },
  },
});
