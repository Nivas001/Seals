import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getInquiries, toggleInquiryStatus, updateLead, leadFiles } from "@/lib/admin";
import { useAdminSession } from "@/components/admin/AdminContext";
import { toast } from "sonner";
import { InquiriesKanban, COLUMNS } from "@/components/admin/InquiriesKanban";
import { downloadCsv } from "@/components/admin/export";
export const Route = createFileRoute("/admin/_layout/inquiries")({ component: Leads });
function Leads() {
  const { session } = useAdminSession(),
    token = session.access_token,
    cache = useQueryClient();
  const [query, search] = useState(() => new URLSearchParams(location.search).get("q") || ""),
    [board, toggle] = useState(false),
    [filter, select] = useState(""),
    [selected, show] = useState("");
  const q = useQuery({
    queryKey: ["inquiries", session.user.id],
    queryFn: () => getInquiries({ data: { token } }),
    retry: 1,
    staleTime: 0,
  });
  const list =
    q.data?.filter(
      (i) =>
        (!filter || filter === i.status) &&
        [i.name, i.subject, i.email, i.category, i.message]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    ) || [];
  const item = q.data?.find((i) => i.id === selected);
  const files = useQuery({
    queryKey: ["files", selected],
    queryFn: () => leadFiles({ data: { token, id: selected } }),
    enabled: !!selected,
  });
  async function change(id: string, status: string) {
    try {
      await toggleInquiryStatus({
        data: { token, id, status: status as (typeof COLUMNS)[number] },
      });
      toast.success("Inquiry updated.");
      cache.invalidateQueries({ queryKey: ["overview"] });
    } catch {
      toast.error("Could not update status.");
    } finally {
      await q.refetch();
    }
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await updateLead({
        data: {
          token,
          id: selected,
          notes: String(f.get("notes")),
          followUp: String(f.get("date")) || null,
        },
      });
      await q.refetch();
      toast.success("Notes saved.");
    } catch {
      toast.error("Notes could not be saved.");
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <h1>Inquiries</h1>
        <div className="switch">
          {["List", "Board"].map((s, i) => (
            <button key={s} aria-pressed={!!i === board} onClick={() => toggle(!!i)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="fields flex flex-wrap gap-3">
        <label className="flex-1 min-w-40">
          <input
            aria-label="Search inquiries"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search customer, email or product"
          />
        </label>
        <label>
          <select
            aria-label="Status filter"
            value={filter}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">All statuses</option>
            {COLUMNS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <button
          className="pill"
          onClick={() =>
            downloadCsv("inquiries", [
              ["Customer", "Email", "Subject", "Status", "Created", "Follow up"],
              ...list.map((i) => [
                i.name,
                i.email,
                i.subject,
                i.status,
                i.createdAt.toISOString(),
                i.followUp?.toISOString(),
              ]),
            ])
          }
        >
          Export CSV
        </button>
      </div>
      {q.isError ? (
        <button className="pill" onClick={() => q.refetch()}>
          Could not load inquiries · Retry
        </button>
      ) : q.isPending ? (
        "Loading inquiries…"
      ) : !list.length ? (
        "No matching inquiries."
      ) : board ? (
        <InquiriesKanban inquiries={list} onStatusChange={change} />
      ) : (
        <div className="glass pad data">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Follow-up</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td>
                    <button className="font-semibold underline" onClick={() => show(i.id)}>
                      {i.name}
                    </button>
                  </td>
                  <td>
                    {i.subject}
                    {i.notification === "Failed" && (
                      <p className="muted">Email notification failed</p>
                    )}
                  </td>
                  <td>
                    <select
                      aria-label={"Status for " + i.name}
                      value={i.status}
                      onChange={(e) => change(i.id, e.target.value)}
                    >
                      {COLUMNS.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </td>
                  <td>{i.followUp?.toISOString().slice(0, 10) || "—"}</td>
                  <td>{i.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {item && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          className="panel glass"
          onClose={() => show("")}
        >
          <form className="fields stack" onSubmit={save}>
            <div className="row">
              <h2>{item.name}</h2>
              <button type="button" className="pill" onClick={() => show("")}>
                Close
              </button>
            </div>
            <a href={"mailto:" + item.email}>{item.email}</a>
            <b>{item.subject}</b>
            <p className="whitespace-pre-wrap break-words">{item.message}</p>
            {files.data?.map((file, i) => (
              <a
                key={i}
                download={file.filename}
                href={"data:application/octet-stream;base64," + file.content}
              >
                Download {file.filename}
              </a>
            ))}
            <label>
              Internal notes
              <textarea name="notes" rows={4} maxLength={5000} defaultValue={item.notes} />
            </label>
            <label>
              Follow up on
              <input
                type="date"
                name="date"
                defaultValue={item.followUp?.toISOString().slice(0, 10)}
              />
            </label>
            <button className="action">Save notes</button>
          </form>
        </dialog>
      )}
    </div>
  );
}
