import { createFileRoute } from "@tanstack/react-router";
import { db } from "@/lib/db";
import { z } from "zod";
const statuses = {
  "email.delivered": "Delivered",
  "email.bounced": "Bounced",
  "email.complained": "Complaint",
  "email.failed": "Failed",
} as const;
export const Route = createFileRoute("/api/resend")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env.RESEND_WEBHOOK_SECRET;
        if (!key) return new Response(null, { status: 503 });
        const { Webhook } = await import("svix");
        let payload;
        try {
          payload = new Webhook(key).verify(
            await request.text(),
            Object.fromEntries(request.headers.entries()),
          );
        } catch {
          return new Response("Invalid signature", { status: 401 });
        }
        const parsed = z
          .object({ type: z.string(), data: z.object({ email_id: z.string() }) })
          .safeParse(payload);
        if (!parsed.success || !Object.hasOwn(statuses, parsed.data.type))
          return new Response(null, { status: 204 });
        const status = statuses[parsed.data.type as keyof typeof statuses];
        await db.$transaction(async (tx) => {
          const providerId = parsed.data.data.email_id;
          const delivery = await tx.delivery.findUnique({ where: { providerId } });
          if (!delivery) return;
          await tx.delivery.updateMany({
            where: {
              providerId,
              status: status === "Delivered" ? "Accepted" : { notIn: ["Complaint", "Bounced"] },
            },
            data: { status },
          });
          if (status === "Bounced" || status === "Complaint")
            await tx.subscriber.updateMany({
              where: { id: delivery.subscriberId, unsubscribedAt: null },
              data: { unsubscribedAt: new Date() },
            });
        });
        return new Response(null, { status: 204 });
      },
    },
  },
});
