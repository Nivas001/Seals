import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, UserPlus } from "lucide-react";
import { listAdmins, changeAdmin } from "@/lib/access";
import { useAdminSession } from "./AdminContext";
import { toast } from "sonner";

export function AccessPanel() {
  const { session } = useAdminSession(),
    token = session.access_token;
  const cache = useQueryClient();
  const [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false);
  const q = useQuery({
    queryKey: ["admins", session.user.id],
    queryFn: () => listAdmins({ data: { token } }),
    staleTime: 0,
    retry: 1,
  });
  async function change(action: "add" | "remove", address: string) {
    const target = address.trim().toLowerCase();
    if (action === "add" && q.data?.admins.some((a) => a.email === target))
      return toast.error("That address is already approved.");
    if (
      !confirm(
        action === "add"
          ? "Give " +
              target +
              " full administrator access, including permission to manage administrators?"
          : "Remove administrator access for " + target + "?",
      )
    )
      return;
    setBusy(true);
    try {
      await changeAdmin({ data: { token, email: target, action } });
      if (action === "add") setEmail("");
      await q.refetch();
      cache.invalidateQueries({ queryKey: ["activity"] });
      toast.success(
        action === "add" ? "Administrator approved. No email was sent." : "Access removed.",
      );
    } catch {
      toast.error("Unable to update access. Refresh the list and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="glass pad stack access-panel">
      <div className="row">
        <h2>Administrator access</h2>
        <ShieldCheck size={22} />
      </div>
      <p>
        Only these verified email addresses can access the workspace. Every administrator can manage
        this list.
      </p>
      {q.isError ? (
        <button className="pill" onClick={() => q.refetch()}>
          Retry loading administrators
        </button>
      ) : !q.data ? (
        "Checking access…"
      ) : (
        <>
          {q.data.admins.map(({ email }) => (
            <div key={email} className="row access-entry">
              <span>{email}</span>
              {email === q.data.me ? (
                <span className="tag">You</span>
              ) : (
                <button className="pill" disabled={busy} onClick={() => change("remove", email)}>
                  Remove
                </button>
              )}
            </div>
          ))}
          <form
            className="fields access-add"
            onSubmit={(e) => {
              e.preventDefault();
              change("add", email);
            }}
          >
            <label>
              New administrator email
              <input
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </label>
            <button className="action" disabled={busy}>
              <UserPlus size={16} />
              Add administrator
            </button>
          </form>
          <p className="muted">
            Share the admin login link with the new administrator. They can use Google once enabled
            or choose “Set up a password” to verify their address.
          </p>
        </>
      )}
    </section>
  );
}
