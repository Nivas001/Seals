import { createFileRoute } from "@tanstack/react-router";
import { Admin } from "@/components/admin/Appearance";
import "@fontsource/lilita-one/latin-400.css";
import "@/admin.css";
export const Route = createFileRoute("/admin")({
  component: Admin,
  head: () => ({ meta: [{ name: "robots", content: "noindex,nofollow" }] }),
});
