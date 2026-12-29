import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";

// Note: TanStackRouterVite is already included inside tanstackStart — do NOT add it separately.
// vite-tsconfig-paths is replaced by Vite's native resolve.tsconfigPaths below.
export default defineConfig({
  // Separates cached pages of one deployment from the next (src/lib/edge-cache.ts).
  define: { __BUILD_ID__: JSON.stringify(Date.now().toString(36)) },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart(),
    react(),
    tailwindcss(),
  ],
  resolve: {
    tsconfigPaths: true,
  },
});
