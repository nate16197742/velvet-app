import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.velvet.creatorapp",
  appName: "Velvet",
  webDir: "out",
  server: {
    // Replace with your live deployed HTTPS frontend URL (e.g., https://velvet-app.vercel.app)
    url: process.env.CAPACITOR_SERVER_URL || "http://10.0.2.2:3000",
    cleartext: true,
  },
};

export default config;
