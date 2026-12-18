import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 150000,
  workers: 1,
  webServer: {
    command: "npm run dev -- --host 0.0.0.0",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
  use: {
    baseURL: "http://localhost:5173",
    viewport: { width: 820, height: 710 },
    launchOptions: {
      executablePath: process.env.CHROME,
      args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
    },
  },
});
