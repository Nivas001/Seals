import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useReducedMotion, animate } from "framer-motion";
import { getDashboardStats, getTrends } from "@/lib/admin";
import { getCampaigns } from "@/lib/campaigns";
import { useAdminSession } from "@/components/admin/AdminContext";
import { Usage } from "@/components/admin/Usage";
import { ArrowUpRight, ArrowRight, Inbox, Package, Users, Eye } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
export const Route = createFileRoute("/admin/_layout/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Overview · AARRKKAA" }] }),
});
function Count({ value }: { value: number }) {
  const [n, set] = useState(0),
    reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const a = animate(0, value, {
      duration: 0.76,
      ease: "easeOut",
      onUpdate: (v) => set(Math.round(v)),
    });
    return () => a.stop();
  }, [value, reduce]);
  return <span aria-label={String(value)}>{(reduce ? value : n).toLocaleString("en-IN")}</span>;
}
function Dashboard() {
  const { session } = useAdminSession(),
    [days, period] = useState(30),
    [metric, select] = useState<"Views" | "Inquiries">("Views"),
    reduce = useReducedMotion();
  const data = { token: session.access_token, days },
    uid = session.user.id;
  const q = useQuery({
    staleTime: 0,
    queryKey: ["overview", uid],
    queryFn: () => getDashboardStats({ data }),
    retry: 1,
  });
  const t = useQuery({
    queryKey: ["trends", uid, days],
    queryFn: () => getTrends({ data }),
    retry: 1,
  });
  const c = useQuery({
    staleTime: 0,
    queryKey: ["campaigns", uid],
    queryFn: () => getCampaigns({ data: { token: data.token } }),
    retry: false,
  });
  const s = q.data,
    trend = t.data,
    latest = trend?.points.reduce((a, p) => a + p.Inquiries, 0);
  const next = c.data?.campaigns
    .filter((i) => ["Scheduled", "Waiting", "Sending"].includes(i.status))
    .sort((a, b) => Number(a.scheduledAt) - Number(b.scheduledAt))[0];
  const cards = [
    ["Open leads", s?.active, Inbox, "inquiries"],
    ["Subscribers", s?.subscriberCount, Users, "subscribers"],
    ["Products", s?.productCount, Package, "products"],
    ["Est. page views", trend?.points.reduce((a, p) => a + p.Views, 0), Eye, "analytics"],
  ] as const;
  return (
    <>
      <div className="row">
        <div>
          <h1>Command Center</h1>
          <p className="muted">Inquiries, catalog and newsletter activity at a glance.</p>
        </div>
        <div className="switch">
          {[7, 30, 90].map((n) => (
            <button key={n} aria-pressed={n === days} onClick={() => period(n)}>
              {n} days
            </button>
          ))}
        </div>
      </div>
      {q.isError && (
        <p role="alert">
          Could not load business totals.{" "}
          <button className="pill" onClick={() => q.refetch()}>
            Retry
          </button>
        </p>
      )}
      <div className="board">
        <section className="glass pad stack">
          <div className="row">
            <h3>Total inquiries</h3>
            <ArrowUpRight size={18} />
          </div>
          <span className="number big">{s ? <Count value={s.inquiryCount} /> : "—"}</span>
          <p className="mini">
            {latest != null && trend ? (
              <>
                <span className="tag">{latest} new</span> in {days} days · {trend.previous} prior
              </>
            ) : (
              "All customer requests"
            )}
          </p>
          <div className="row">
            <Link className="action" to="/admin/inquiries">
              View inquiries <ArrowRight size={15} />
            </Link>
            <Link className="pill" to="/admin/analytics">
              Analytics
            </Link>
          </div>
        </section>
        <div className="metrics">
          {cards.map(([label, value, Icon, slug]) => (
            <Link className="glass metric" key={slug} to={`/admin/${slug}`}>
              <div className="row mini">
                {label}
                <Icon size={16} />
              </div>
              <span className="number">{value == null ? "—" : <Count value={value} />}</span>
              <span className="muted">
                {slug === "analytics"
                  ? days + " days"
                  : slug === "products"
                    ? "Published"
                    : slug === "subscribers"
                      ? "Subscribed"
                      : "Needs attention"}
              </span>
            </Link>
          ))}
        </div>
        <section className="glass pad">
          <div className="row">
            <h3>Site activity</h3>
            <select
              aria-label="Chart metric"
              value={metric}
              onChange={(e) => select(e.target.value as typeof metric)}
            >
              <option>Views</option>
              <option>Inquiries</option>
            </select>
          </div>
          <p className="muted">
            {metric === "Views" ? "Page views · Likely bots excluded" : "Daily inquiries"} · Last{" "}
            {days} days
          </p>
          {trend ? (
            <div style={{ height: 195, marginTop: 14 }}>
              <ResponsiveContainer>
                <BarChart data={trend.points}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                  <XAxis
                    dataKey="name"
                    minTickGap={22}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip
                    contentStyle={{ background: "var(--card)", borderRadius: 13 }}
                    cursor={{ fill: "var(--border)" }}
                  />
                  <Bar
                    dataKey={metric}
                    isAnimationActive={!reduce}
                    fill="var(--accent-ink)"
                    radius={[5, 5, 1, 1]}
                    animationDuration={850}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : t.isError ? (
            <button className="pill" onClick={() => t.refetch()}>
              Retry chart
            </button>
          ) : (
            "Loading activity…"
          )}
        </section>
        <div className="stack">
          <Usage />
          <Link className="glass pad" to="/admin/newsletter">
            <div className="row">
              <h3>Next newsletter</h3>
              <ArrowUpRight size={17} />
            </div>
            <p className="muted">
              {next
                ? next.subject +
                  " · " +
                  next.scheduledAt?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) +
                  " IST"
                : c.data
                  ? "No scheduled campaigns"
                  : "Open campaign manager"}
            </p>
          </Link>
        </div>
        <section className="glass pad wide">
          <div className="row">
            <h3>Recent inquiries</h3>
            <Link className="pill" to="/admin/inquiries">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="data">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {s?.recentInquiries.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <a href={"/admin/inquiries?q=" + encodeURIComponent(i.name)}>{i.name}</a>
                    </td>
                    <td>{i.subject}</td>
                    <td>
                      <span className="tag">{i.status}</span>
                    </td>
                    <td>
                      {i.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {s && !s.recentInquiries.length && <p>No inquiries yet.</p>}
          </div>
        </section>
        {s && s.groups.length > 0 && (
          <section className="glass pad" style={{ gridColumn: "1/-1" }}>
            <h3>Published products by category</h3>
            <div className="row">
              <PieChart width={156} height={156}>
                <Pie
                  data={s.groups}
                  dataKey="value"
                  innerRadius={50}
                  outerRadius={72}
                  paddingAngle={2}
                  isAnimationActive={!reduce}
                >
                  {s.groups.map((g, i) => (
                    <Cell
                      key={g.name}
                      fill={["#087564", "#c08948", "#708593", "#463932", "#999c74"][i % 5]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
              <div className="flex flex-wrap flex-1 gap-2">
                {s.groups.map((g) => (
                  <span className="tag" key={g.name}>
                    {g.name} · {g.value}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
