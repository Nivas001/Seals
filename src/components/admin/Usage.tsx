import { useQuery } from "@tanstack/react-query";
import { getUsage } from "@/lib/campaigns";
import { useAdminSession } from "./AdminContext";
import { RefreshCw } from "lucide-react";
export function Usage() {
  const { session } = useAdminSession();
  const q = useQuery({
    queryKey: ["usage", session.user.id],
    queryFn: () => getUsage({ data: { token: session.access_token } }),
    staleTime: 60000,
    retry: 1,
  });
  const u = q.data?.limits;
  return (
    <section className="glass pad stack">
      <div className="row">
        <h3>Email capacity</h3>
        <button aria-label="Refresh usage" onClick={() => q.refetch()}>
          <RefreshCw className={q.isFetching ? "animate-spin" : ""} size={15} />
        </button>
      </div>
      {u ? (
        (["daily", "monthly"] as const).map((key) => {
          const p = u[key],
            ratio = p.limit ? Math.min(100, (100 * p.used) / p.limit) : 0;
          return (
            <div key={key}>
              <div className="row mini">
                <span>{key === "daily" ? "Today" : "Billing month"}</span>
                <span>
                  {p.used} / {p.limit ?? "Unlimited"}
                </span>
              </div>
              <div className="meter">
                <i
                  style={{
                    width: ratio + "%",
                    background: ratio >= 90 ? "#b94231" : ratio >= 70 ? "#ba741b" : undefined,
                  }}
                />
              </div>
              <p className="muted">
                {p.limit !== null ? Math.max(0, p.limit - p.used) + " remaining" : "No daily limit"}
                {ratio >= 90 ? " · Low capacity" : ""}
              </p>
            </div>
          );
        })
      ) : (
        <p className="muted">
          {q.isPending
            ? "Checking Resend…"
            : "Usage unavailable. Check the Resend key in Worker settings."}
        </p>
      )}
      {q.data?.recent != null && (
        <p className="mini">{q.data.recent} newsletters accepted in 30 days</p>
      )}
      {u && <small>Checked {new Date(q.dataUpdatedAt).toLocaleTimeString()}</small>}
    </section>
  );
}
