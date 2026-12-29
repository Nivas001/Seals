import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSubscribers } from "@/lib/admin";
import { useAdminSession } from "@/components/admin/AdminContext";
import { downloadCsv } from "@/components/admin/export";
export const Route = createFileRoute("/admin/_layout/subscribers")({ component: Subscribers });
function Subscribers() {
  const { session } = useAdminSession(),
    [text, search] = useState(""),
    [active, filter] = useState(true);
  const q = useQuery({
    queryKey: ["subscribers", session.user.id],
    queryFn: () => getSubscribers({ data: { token: session.access_token } }),
    retry: 1,
    staleTime: 0,
  });
  const rows =
    q.data?.filter(
      (i) => (!active || !i.unsubscribedAt) && i.email.toLowerCase().includes(text.toLowerCase()),
    ) || [];
  return (
    <div className="stack">
      <div className="row">
        <h1>Subscribers</h1>
        <Link className="action" to="/admin/newsletter">
          Create newsletter
        </Link>
      </div>
      <section className="glass pad stack">
        <div className="row fields">
          <label>
            <input
              placeholder="Search email addresses"
              aria-label="Search email addresses"
              value={text}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label>
            <input type="checkbox" checked={active} onChange={() => filter(!active)} /> Active only
          </label>
          <button
            className="pill"
            onClick={() =>
              downloadCsv("subscribers", [
                ["Email", "Subscribed on", "Status"],
                ...rows.map((i) => [
                  i.email,
                  i.createdAt.toISOString(),
                  i.unsubscribedAt ? "Unsubscribed" : "Active",
                ]),
              ])
            }
          >
            Export CSV
          </button>
        </div>
        {q.isError ? (
          <button className="pill" onClick={() => q.refetch()}>
            Retry loading subscribers
          </button>
        ) : q.isPending ? (
          "Loading…"
        ) : !rows.length ? (
          "No matching subscribers."
        ) : (
          <div className="data">
            <table>
              <thead>
                <tr>
                  <th>Email address</th>
                  <th>Subscribed on</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id}>
                    <td>{i.email}</td>
                    <td>{i.createdAt.toLocaleDateString()}</td>
                    <td>{i.unsubscribedAt ? "Unsubscribed" : "Active"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
