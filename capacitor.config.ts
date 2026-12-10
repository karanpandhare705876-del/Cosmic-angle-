import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.aether.universal",
  appName: "AETHER",
  webDir: "dist",
  bundledWebRuntime: false,
  android: {
    backgroundColor: "#080d18"
  }
};

export default config;
