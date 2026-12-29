import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useReducedMotion } from "framer-motion";
import {
  LineChart,
  Line,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import { getTrafficAnalytics } from "@/lib/admin";
import { useAdminSession } from "@/components/admin/AdminContext";

export const Route = createFileRoute("/admin/_layout/analytics")({
  component: Analytics,
  head: () => ({ meta: [{ title: "Analytics · AARRKKAA" }] }),
});
function Analytics() {
  const { session } = useAdminSession();
  const [days, setDays] = useState(30);
  const reduce = useReducedMotion();
  const { data, isPending, refetch } = useQuery({
    queryKey: ["public-traffic", session.user.id, days],
    queryFn: () => getTrafficAnalytics({ data: { token: session.access_token, days } }),
    staleTime: 60000,
    retry: 1,
  });
  return (
    <div className="stack">
      <div className="row flex-wrap">
        <div>
          <h1>Website traffic</h1>
          <p className="muted">Public pages · Includes today · India time</p>
        </div>
        <div className="switch">
          {[7, 30, 90].map((n) => (
            <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>
              {n} days
            </button>
          ))}
        </div>
      </div>
      <div className="stack">
        {isPending ? (
          <p role="status">Loading page views…</p>
        ) : !data ? (
          <p role="alert">
            Traffic unavailable.{" "}
            <button className="pill" onClick={() => refetch()}>
              Retry
            </button>
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                [
                  "Est. page views",
                  data.totalViews,
                  "Previous " + days + " days · " + data.previous,
                ],
                ["Today", data.chartData.at(-1)?.Views ?? 0, "Likely bots excluded"],
                ["Likely automated", data.botViews, "Based on browser identity"],
                ["All page views", data.totalViews + data.botViews, "Includes automation"],
              ].map(([label, value, hint]) => (
                <section key={label} className="glass pad stack">
                  <h3>{label}</h3>
                  <strong className="number">{value.toLocaleString("en-IN")}</strong>
                  <small className="muted">{hint}</small>
                </section>
              ))}
            </div>
            <section className="glass pad stack min-w-0">
              <h2>Daily page views</h2>
              <div className="h-64 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.chartData} margin={{ left: -20, right: 10, top: 10 }}>
                    <CartesianGrid vertical={false} stroke="currentColor" opacity={0.12} />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                      fontSize={11}
                      stroke="currentColor"
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      stroke="currentColor"
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: 14, color: "#162232", background: "#fff" }}
                    />
                    <Legend />
                    <Line
                      name="Est. page views"
                      dataKey="Views"
                      stroke="#138978"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={!reduce}
                    />
                    <Line
                      name="Likely automated"
                      dataKey="Automated"
                      stroke="#be7338"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                      isAnimationActive={!reduce}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="muted text-sm">
                Each visible page load or navigation can count again. Tracking requires JavaScript.
                Bot filtering is approximate and the same person may account for several views.
              </p>
            </section>
            <h2>Where estimated views came from</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {["Pages", "Referring sites", "Countries", "Operating systems"].map((title) => {
                const rows = data.groups.filter((g) => g.dimension === title);
                return (
                  <section className="glass pad stack min-w-0" key={title}>
                    <h3>{title}</h3>
                    {!rows.length && <p className="muted">No views in this period.</p>}
                    {rows.map(({ name, views }) => (
                      <div key={name}>
                        <div className="flex gap-3 justify-between text-sm">
                          <span className="truncate" title={name}>
                            {name}
                          </span>
                          <b>{views}</b>
                        </div>
                        <div className="mt-2 rounded-full bg-slate-400/15 h-1.5">
                          <div
                            className="rounded-full bg-teal-600 h-full"
                            style={{ width: (100 * views) / Math.max(1, data.totalViews) + "%" }}
                          />
                        </div>
                      </div>
                    ))}
                  </section>
                );
              })}
            </div>
            <p className="muted text-sm">
              A referral can remain the same across several pages. To see how often the site
              appeared in Google results, open{" "}
              <a
                className="underline"
                target="_blank"
                rel="noreferrer"
                href="https://search.google.com/search-console/performance/search-analytics"
              >
                Search Console
              </a>
              .
            </p>
          </>
        )}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Datadog Overview</h2>
          </div>
          <div className="rounded-2xl border border-border bg-surface overflow-hidden shadow-sm h-[600px] xl:h-[800px]">
            <iframe
              loading="lazy"
              src="https://p.us5.datadoghq.com/sb/4de922cb-7df5-11f1-9ddf-fa7143159411-eadfd38513c3cb9351d3c652f831798a"
              className="w-full h-full border-0"
              title="Datadog Analytics Dashboard"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
