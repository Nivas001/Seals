import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Usage } from "@/components/admin/Usage";
import { useAdminSession } from "@/components/admin/AdminContext";
import { getCampaigns, manageCampaign } from "@/lib/campaigns";
export const Route = createFileRoute("/admin/_layout/newsletter")({ component: Newsletter });
const empty = { subject: "", body: "", url: "", id: undefined as string | undefined };
const templates = [
  "New product announcement",
  "Catalog update",
  "Maintenance tips",
  "Company news",
  "Festival greetings",
];
function Newsletter() {
  const { session } = useAdminSession(),
    token = session.access_token,
    key = "arka-draft-" + session.user.id;
  const [form, set] = useState(empty),
    [date, schedule] = useState(""),
    [busy, wait] = useState(false),
    [mobile, resize] = useState(false);
  const q = useQuery({
    staleTime: 0,
    queryKey: ["campaigns", session.user.id],
    queryFn: () => getCampaigns({ data: { token } }),
    retry: 1,
  });
  useEffect(() => {
    try {
      set(JSON.parse(localStorage.getItem(key) || "null") || empty);
    } catch {}
  }, [key]);
  function edit(next: typeof form) {
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  async function submit(action: "Draft" | "Schedule" | "Test" | "Cancel", item = form) {
    if (!item.body.trim() || !item.subject.trim())
      return toast.error("Enter a subject and message.");
    if (item.url && !/^https:\/\//i.test(item.url)) return toast.error("Use an HTTPS link.");
    if (action === "Schedule" && (!date || Date.parse(date + "+05:30") <= Date.now()))
      return toast.error("Choose a future date and time in India.");
    if (
      action === "Schedule" &&
      !confirm(
        "Schedule “" +
          item.subject +
          "” for " +
          q.data?.count +
          " subscribers on " +
          date.replace("T", " ") +
          " IST?",
      )
    )
      return;
    if (action === "Cancel" && !confirm("Cancel this scheduled newsletter?")) return;
    wait(true);
    try {
      const message = await manageCampaign({
        data: {
          ...item,
          action,
          token,
          audience: q.data?.count,
          at: action === "Schedule" ? new Date(date + "+05:30").toISOString() : undefined,
        },
      });
      toast.success(message);
      if (action === "Draft" || action === "Schedule") {
        edit(empty);
        schedule("");
      }
      await q.refetch();
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Unable to save this campaign. Check email settings.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <h1>Newsletter</h1>
        <Link className="pill" to="/admin/subscribers">
          {q.data?.count ?? "—"} active subscribers
        </Link>
      </div>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 items-start">
        <section className="glass pad fields stack">
          <div className="row">
            <h2>{form.id ? "Edit draft" : "New campaign"}</h2>
            <button className="pill" onClick={() => edit(empty)}>
              Clear
            </button>
          </div>
          <label>
            Start from a template
            <select
              value=""
              onChange={(e) => {
                if (e.target.value)
                  edit({
                    ...form,
                    subject: e.target.value,
                    body: [
                      "Explore our latest industrial components and request specifications for your application.",
                      "Our refreshed product catalog is ready. Browse the latest ranges and technical specifications.",
                      "Before your next maintenance shutdown, review your seal inventory and check replacement lead times.",
                      "Here’s the latest from our team in Hosur.",
                      "Warm wishes from all of us at AARRKKAA International.",
                    ][+e.target.selectedIndex - 1],
                    url: "https://www.aarrkkaa.com/",
                  });
              }}
            >
              <option value="">Choose a template</option>
              {templates.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <input
              maxLength={150}
              value={form.subject}
              onChange={(e) => edit({ ...form, subject: e.target.value })}
            />
          </label>
          <label>
            Message
            <textarea
              rows={8}
              maxLength={30000}
              value={form.body}
              onChange={(e) => edit({ ...form, body: e.target.value })}
            />
          </label>
          <label>
            Optional link
            <input
              placeholder="https://"
              type="url"
              value={form.url}
              onChange={(e) => edit({ ...form, url: e.target.value })}
            />
          </label>
          <p className="muted">
            Changes save on this device. Save a draft to continue on another device.
          </p>
          <div className="row">
            <button className="pill" disabled={busy} onClick={() => submit("Draft")}>
              Save draft
            </button>
            <button className="pill" disabled={busy} onClick={() => submit("Test")}>
              Send test to me
            </button>
          </div>
          <label>
            Schedule for all active subscribers · India time
            <input type="datetime-local" value={date} onChange={(e) => schedule(e.target.value)} />
          </label>
          <div className="row">
            <button
              className="pill"
              onClick={() =>
                schedule(new Date(Date.now() + 332 * 60000).toISOString().slice(0, 16))
              }
            >
              In 2 minutes
            </button>
            <button
              className="action"
              disabled={busy || !q.data?.count}
              onClick={() => submit("Schedule")}
            >
              Schedule newsletter
            </button>
          </div>
          <p className="muted">
            Five messages are reserved for customer inquiries. Sending pauses if quota cannot be
            verified.
          </p>
        </section>
        <div className="stack">
          <section className="glass pad stack">
            <div className="row">
              <h3>Preview</h3>
              <button className="pill" onClick={() => resize(!mobile)}>
                {mobile ? "Desktop" : "Mobile"}
              </button>
            </div>
            <div
              style={{
                width: "100%",
                maxWidth: mobile ? 320 : 600,
                background: "#fff",
                color: "#233331",
                padding: 25,
                borderRadius: 15,
                overflowWrap: "anywhere",
                margin: "auto",
              }}
            >
              <b style={{ color: "#076958" }}>AARRKKAA INTERNATIONAL</b>
              <h2 className="my-5">{form.subject || "Email subject"}</h2>
              <p className="whitespace-pre-wrap">{form.body || "Your message will appear here."}</p>
              {form.url && <p className="my-5">Learn more →</p>}
              <hr className="my-4" />
              <small>Hosur, Tamil Nadu, India · Unsubscribe</small>
            </div>
          </section>
          <Usage />
        </div>
      </div>
      <section className="glass pad stack">
        <h2>Campaign history</h2>
        {q.isError ? (
          <button className="pill" onClick={() => q.refetch()}>
            Campaigns unavailable · Retry
          </button>
        ) : q.data?.campaigns.length === 0 ? (
          "No campaigns yet."
        ) : null}
        {q.data?.campaigns.map((c) => {
          const item = { subject: c.subject, body: c.body, id: c.id, url: c.url || "" };
          return (
            <div key={c.id} className="row">
              <div>
                <b>{c.subject}</b>
                <p className="muted">
                  {c.status} · {c._count.deliveries} recipients ·{" "}
                  {c.scheduledAt?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) ||
                    "Unscheduled"}{" "}
                  {c.scheduledAt ? "IST" : ""}
                </p>
                <small>{c.stats}</small>
              </div>
              <div className="row">
                <button
                  className="pill"
                  onClick={() => {
                    edit({ ...item, id: c.status === "Draft" ? c.id : undefined });
                    window.scrollTo(0, 0);
                  }}
                >
                  {c.status === "Draft" ? "Edit" : "Duplicate"}
                </button>
                {["Scheduled", "Waiting"].includes(c.status) && (
                  <button className="pill" disabled={busy} onClick={() => submit("Cancel", item)}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
