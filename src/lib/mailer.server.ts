import { db } from "./db";
import { z } from "zod";
const period = z.object({
  used: z.number(),
  limit: z.number().nullable(),
  resets_at: z.string().nullable().optional(),
});
export async function usage() {
  const key = process.env.RESEND_USAGE_API_KEY || process.env.RESEND_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch("https://api.resend.com/usage", {
      headers: { Authorization: "Bearer " + key },
      signal: AbortSignal.timeout(6500),
    });
    if (!r.ok) return null;
    return z.object({ daily: period, monthly: period }).parse(((await r.json()) as any).emails);
  } catch {
    return null;
  }
}
export const capacity = (u: NonNullable<Awaited<ReturnType<typeof usage>>>) =>
  Math.max(
    0,
    Math.min(...[u.daily, u.monthly].map((p) => (p.limit === null ? Infinity : p.limit - p.used))) -
      5,
  );
export async function send(payload: Record<string, unknown>, id: string) {
  const key = process.env.RESEND_API_KEY,
    from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) throw Error("Email service is not configured.");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      "Idempotency-Key": id,
    },
    body: JSON.stringify({ from, ...payload }),
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error("Mail provider returned " + r.status);
  return z.object({ id: z.string() }).parse(await r.json()).id;
}
export function newsletterPayload(
  c: { subject: string; body: string; url?: string | null },
  to: string,
  optOut?: string,
) {
  const unsub = optOut ? "https://www.aarrkkaa.com/unsubscribe/" + optOut : "";
  const esc = (x: string) =>
    x
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const html =
    '<div style="max-width:580px;padding:28px;margin:auto;font:16px/1.65 Arial;color:#233331"><b style="color:#076958">AARRKKAA INTERNATIONAL</b><h1>' +
    esc(c.subject) +
    "</h1><p>" +
    esc(c.body).replaceAll("\n", "<br>") +
    "</p>" +
    (c.url ? '<a style="color:#076958" href="' + esc(c.url) + '">Learn more →</a>' : "") +
    "<hr><small>AARRKKAA International · Hosur, Tamil Nadu, India" +
    (unsub ? ' · <a href="' + unsub + '">Unsubscribe</a>' : " · Test preview") +
    "</small></div>";
  return {
    to,
    subject: c.subject,
    html,
    ...(unsub
      ? {
          headers: {
            "List-Unsubscribe": "<" + unsub + ">",
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }
      : {}),
  };
}
// Bound each run. The unique delivery row and stable provider key cover overlapping ticks and retries.
export async function dispatch() {
  const now = new Date();
  const campaign = await db.campaign.findFirst({
    where: { status: { in: ["Scheduled", "Sending", "Waiting"] }, scheduledAt: { lte: now } },
    orderBy: { scheduledAt: "asc" },
  });
  if (!campaign) return;
  const u = await usage();
  const budget = u ? Math.min(10, capacity(u)) : 0;
  if (!budget) {
    await db.campaign.updateMany({
      where: { id: campaign.id, status: campaign.status },
      data: { status: "Waiting" },
    });
    return;
  }
  const claim = await db.campaign.updateMany({
    where: { id: campaign.id, updatedAt: campaign.updatedAt, status: campaign.status },
    data: { status: "Sending" },
  });
  if (!claim.count) return;
  const retry = new Date(+now - 5 * 60000);
  const eligible = {
    campaignId: campaign.id,
    OR: [{ status: "Pending" }, { status: "Trying", lastAttempt: { lt: retry } }],
  };
  const batch = await db.delivery.findMany({ where: eligible, take: budget });
  for (const d of batch) {
    const locked = await db.delivery.updateMany({
      where: { ...eligible, id: d.id, attempts: d.attempts },
      data: { status: "Trying", attempts: { increment: 1 }, lastAttempt: now },
    });
    if (!locked.count) continue;
    const sub = await db.subscriber.findUnique({ where: { id: d.subscriberId } });
    const where = { id: d.id };
    if (!sub || sub.unsubscribedAt) {
      await db.delivery.update({ where, data: { status: "Skipped" } });
      continue;
    }
    if (d.attempts >= 3 || (d.lastAttempt && +now - Number(d.lastAttempt) > 6 * 3600000)) {
      await db.delivery.update({ where, data: { status: "Review" } });
      continue;
    }
    try {
      const providerId = await send(
        newsletterPayload(campaign, sub.email, sub.optOut),
        "campaign/" + d.id,
      );
      await db.delivery.update({
        where,
        data: { status: "Accepted", sentAt: new Date(), providerId },
      });
    } catch {
      console.warn("Campaign delivery pending retry", d.id);
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  const totals = await db.delivery.groupBy({
    by: ["status"],
    where: { campaignId: campaign.id },
    _count: true,
  });
  if (!totals.some((t) => ["Pending", "Trying"].includes(t.status)))
    await db.campaign.update({
      where: { id: campaign.id },
      data: { status: totals.some((t) => t.status === "Review") ? "Review" : "Finished" },
    });
}
