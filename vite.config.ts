import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  // GitHub Pages hosts the web/PWA build under the repository path.
  // Capacitor's Android WebView serves assets from the app root.
  base: mode === "mobile" ? "/" : "/Cosmic-angle-/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [],
      manifest: {
        name: "AETHER Universal Intelligence",
        short_name: "AETHER",
        description: "A modular universal intelligence workspace",
        theme_color: "#080d18",
        background_color: "#080d18",
        display: "standalone",
        start_url: "/Cosmic-angle-/",
        scope: "/Cosmic-angle-/",
        icons: [{ src: "/Cosmic-angle-/aether-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }]
      }
    })
  ]
}));
