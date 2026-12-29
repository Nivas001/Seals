import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "./admin-access.server";
import { db } from "./db";
import { usage, capacity, send, newsletterPayload } from "./mailer.server";
const auth = z.object({ token: z.string() });
export const getUsage = createServerFn({ method: "POST" })
  .validator(auth.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const [limits, recent] = await Promise.all([
      usage(),
      db.delivery
        .count({ where: { sentAt: { gte: new Date(Date.now() - 30 * 86400000) } } })
        .catch(() => null),
    ]);
    return { limits, recent };
  });
export const getCampaigns = createServerFn({ method: "POST" })
  .validator(auth.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const [campaigns, count, deliveryStats] = await Promise.all([
      db.campaign.findMany({
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { deliveries: true } } },
      }),
      db.subscriber.count({ where: { unsubscribedAt: null } }),
      db.delivery.groupBy({ by: ["campaignId", "status"], _count: true }),
    ]);
    return {
      campaigns: campaigns.map((c) => ({
        ...c,
        stats: deliveryStats
          .filter((s) => s.campaignId === c.id)
          .map((s) => s.status + " " + s._count)
          .join(" · "),
      })),
      count,
    };
  });
const form = auth.extend({
  id: z.string().optional(),
  subject: z
    .string()
    .trim()
    .min(1)
    .max(150)
    .regex(/^[^\r\n]+$/),
  body: z.string().trim().min(1).max(30000),
  url: z.union([z.literal(""), z.string().url().startsWith("https://")]),
  at: z.string().datetime().optional(),
  action: z.enum(["Draft", "Schedule", "Test", "Cancel"]),
  audience: z.number().int().optional(),
});
export const manageCampaign = createServerFn({ method: "POST" })
  .validator(form.parse)
  .handler(async ({ data }) => {
    const { token, id, subject, body, url, action, at } = data;
    await requireAdmin(token);
    if (action === "Test") {
      const { createServerSupabase } = await import("./supabase");
      const {
        data: { user },
      } = await createServerSupabase().auth.getUser(token);
      if (!user?.email) throw Error("Sign in again.");
      await send(
        newsletterPayload({ subject: "[Test] " + subject, body, url }, user.email),
        "preview/" + crypto.randomUUID(),
      );
      return "Test sent to your account.";
    }
    const scheduledAt = at ? new Date(at) : null;
    if (action === "Schedule" && (!scheduledAt || +scheduledAt < Date.now()))
      throw Error("Choose a future time.");
    const limits = action === "Schedule" ? await usage() : null;
    return db.$transaction(async (tx) => {
      if (action === "Cancel") {
        if (!id) throw Error("Select a campaign.");
        const result = await tx.campaign.updateMany({
          where: {
            id,
            status: { in: ["Scheduled", "Waiting"] },
            deliveries: { none: { attempts: { gt: 0 } } },
          },
          data: { status: "Cancelled" },
        });
        if (!result.count) throw Error("Campaign has already started.");
      } else {
        const status = action === "Schedule" ? "Scheduled" : "Draft";
        const fields = { subject, body, url, status, scheduledAt };
        const c = id
          ? await tx.campaign.update({ where: { id, status: "Draft" }, data: fields })
          : await tx.campaign.create({ data: fields });
        if (action === "Schedule") {
          const audience = await tx.subscriber.findMany({
            where: { unsubscribedAt: null },
            select: { id: true, email: true },
          });
          const people = [...new Map(audience.map((p) => [p.email.toLowerCase(), p])).values()];
          if (!people.length || people.length !== data.audience)
            throw Error("Audience changed. Refresh before scheduling.");
          if (!limits || capacity(limits) < people.length)
            throw Error("Verify email quota and allow five messages for inquiries.");
          await tx.delivery.createMany({
            data: people.map((p) => ({ campaignId: c.id, subscriberId: p.id })),
          });
        }
      }
      await tx.adminActivity.create({ data: { action: action + " · " + subject } });
      return action === "Schedule"
        ? "Campaign scheduled."
        : action === "Cancel"
          ? "Campaign cancelled."
          : "Draft saved.";
    });
  });
export const getActivity = createServerFn({ method: "POST" })
  .validator(auth.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return db.adminActivity.findMany({ orderBy: { createdAt: "desc" }, take: 25 });
  });

export const getAlerts = createServerFn({ method: "POST" })
  .validator(auth.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const today = new Date(new Date(Date.now() + 19800000).toISOString().slice(0, 10));
    const [active, due, failed, pending, waiting] = await Promise.all([
      db.inquiry.count({ where: { status: "Active" } }),
      db.inquiry.count({
        where: { status: { notIn: ["Completed", "Lost"] }, followUp: { lte: today } },
      }),
      db.inquiry.count({ where: { notification: "Failed" } }),
      db.campaign.count({ where: { status: "Scheduled" } }),
      db.campaign.count({ where: { status: { in: ["Waiting", "Review"] } } }),
    ]);
    return { active, due, failed, pending, waiting };
  });
