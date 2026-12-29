import { AccessPanel } from "@/components/admin/AccessPanel";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAppearance } from "@/components/admin/Appearance";
import { getActivity } from "@/lib/campaigns";
import { useAdminSession } from "@/components/admin/AdminContext";
import { Usage } from "@/components/admin/Usage";
export const Route = createFileRoute("/admin/_layout/settings")({ component: Settings });
function Settings() {
  const { prefs, change } = useAppearance(),
    { session } = useAdminSession();
  const activity = useQuery({
    staleTime: 0,
    queryKey: ["activity", session.user.id],
    queryFn: () => getActivity({ data: { token: session.access_token } }),
    retry: 1,
  });
  return (
    <div className="stack">
      <h1>Settings</h1>
      <AccessPanel />
      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass pad stack">
          <h2>Appearance</h2>
          <div className="row">
            {["Precision", "Foundry", "Steel", "Midnight"].map((name, i) => (
              <button
                className={prefs.wall === i ? "action" : "pill"}
                key={i}
                onClick={() => change({ wall: i })}
              >
                {name}
              </button>
            ))}
          </div>
          <label className="row">
            Wallpaper intensity
            <input
              type="range"
              min={0}
              max={100}
              value={prefs.intensity}
              onChange={(e) => change({ intensity: +e.target.value })}
            />
          </label>
          <label className="row">
            Dark theme
            <input
              type="checkbox"
              checked={prefs.dark}
              onChange={() => change({ dark: !prefs.dark })}
            />
          </label>
          <label className="row">
            Reduce transparency
            <input
              type="checkbox"
              checked={prefs.opaque}
              onChange={() => change({ opaque: !prefs.opaque })}
            />
          </label>
        </div>
        <Usage />
      </div>
      <section className="glass pad stack">
        <h2>System health</h2>
        <p>Administrator verified · {session.user.email}</p>
        <p>
          Database ·{" "}
          {activity.isPending
            ? "Checking…"
            : activity.isError
              ? "Activity log unavailable"
              : "Connected"}
        </p>
        <h3>Recent changes</h3>
        {activity.data?.map((a) => (
          <div key={a.id} className="row">
            {a.action}
            <small>{a.createdAt.toLocaleString()}</small>
          </div>
        ))}
        {activity.data?.length === 0 && <p>No changes recorded yet.</p>}
      </section>
    </div>
  );
}
