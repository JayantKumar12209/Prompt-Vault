import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The browser always talks to the same origin ("/api/..."). In development the
// Vite dev server forwards those requests to the backend, so the HTTP-only
// session cookie and the backend's Origin check behave exactly as in production
// (where a Vercel rewrite plays the same role).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const apiTarget = env.VITE_DEV_API_PROXY_TARGET || "http://localhost:4000";

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // strictPort: the backend only accepts requests whose Origin equals
      // FRONTEND_ORIGIN (http://localhost:5173 by default). If Vite silently
      // moved to another port, every write request would fail with 403.
      port: 5173,
      strictPort: true,
      proxy: { "/api": { target: apiTarget } }
    },
    preview: {
      port: 4173,
      proxy: { "/api": { target: apiTarget } }
    }
  };
});
