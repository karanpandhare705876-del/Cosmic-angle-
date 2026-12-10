import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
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
        start_url: "/",
        scope: "/",
        icons: []
      }
    })
  ]
});
