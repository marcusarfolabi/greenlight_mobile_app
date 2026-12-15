import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.greenlightquiz.mobile",
  appName: "Greenlight Quiz",
  webDir: "out",
  server: {
    hostname: "app.greenlightquiz.com",
    androidScheme: "https",
    iosScheme: "https",
  },
};

export default config;
