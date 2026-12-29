import { createFileRoute } from "@tanstack/react-router";

// The legacy Vercel drain is retired. Page views are recorded by logTraffic.
export const Route = createFileRoute("/api/log-drain")({
  server: {handlers: { POST: () => new Response(null,{status:410}) }}
});
