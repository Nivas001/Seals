import { db } from "./db";
import { Prisma } from "@prisma/client";

const day = 86400000,
  offset = 19800000;
const publicPage = Prisma.sql`path NOT LIKE '/admin%' AND path NOT LIKE '/unsubscribe%'`;
const automated = Prisma.sql`"userAgent" ~* 'bot|crawl|spider|headless|lighthouse|preview|slurp'`;

export async function trafficSeries(days: number) {
  const start = Math.floor((Date.now() + offset) / day) * day - offset - (2 * days - 1) * day;
  const rows = await db.$queryRaw<{ date: string; views: number; bots: number }[]>`
 SELECT to_char("timestamp" + interval '330 minutes','YYYY-MM-DD') AS date,
 (count(*) FILTER (WHERE NOT (${automated})))::int AS views,
 (count(*) FILTER (WHERE ${automated}))::int AS bots
 FROM "VercelTrafficLog" WHERE ${publicPage} AND "timestamp">=${new Date(start)}
 GROUP BY 1`;
  const dates = new Map(rows.map((r) => [r.date, r]));
  const points = Array.from({ length: days * 2 }, (_, i) => {
    const d = new Date(start + i * day + offset);
    const r = dates.get(d.toISOString().slice(0, 10));
    return {
      name: d.toLocaleDateString("en-IN", { timeZone: "UTC", month: "short", day: "numeric" }),
      Views: r?.views ?? 0,
      Automated: r?.bots ?? 0,
    };
  });
  return { start, points };
}

export async function trafficBreakdown(days: number) {
  const { start, points } = await trafficSeries(days);
  const chartData = points.slice(days);
  const totalViews = chartData.reduce((sum, p) => sum + p.Views, 0);
  const botViews = chartData.reduce((sum, p) => sum + p.Automated, 0);
  const previous = points.slice(0, days).reduce((sum, p) => sum + p.Views, 0);
  const groups = await db.$queryRaw<{ dimension: string; name: string; views: number }[]>`
 WITH counts AS (
 SELECT dimension,name,count(*)::int AS views FROM "VercelTrafficLog"
 CROSS JOIN LATERAL (VALUES
 ('Pages',left(split_part(path,'?',1),180)),
 ('Countries',country),
 ('Referring sites',CASE WHEN referrer ~* '^https?://' THEN lower(split_part(referrer,'/',3)) ELSE 'Direct or unknown' END),
 ('Operating systems',CASE WHEN "userAgent" ~* 'android' THEN 'Android'
 WHEN "userAgent" ~* 'iphone|ipad|ipod' THEN 'iOS'
 WHEN "userAgent" ~* 'windows' THEN 'Windows'
 WHEN "userAgent" ~* 'macintosh|mac os' THEN 'macOS'
 WHEN "userAgent" ~* 'linux' THEN 'Linux' ELSE 'Other' END)
 ) AS labels(dimension,name)
 WHERE ${publicPage} AND "timestamp">=${new Date(start + days * day)} AND NOT (${automated})
 GROUP BY 1,2)
 SELECT dimension,name,views FROM
 (SELECT *,row_number() OVER(PARTITION BY dimension ORDER BY views DESC,name) AS rank FROM counts) ranked
 WHERE rank<=6 ORDER BY dimension,rank`;
  return { totalViews, botViews, previous, chartData, groups };
}
