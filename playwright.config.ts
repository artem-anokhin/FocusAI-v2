import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  reporter: "dot",
  use: { baseURL: "http://localhost:4173", ...devices["Pixel 5"], viewport: { width: 390, height: 844 } },
  webServer: { command: "node scripts/serve.mjs", port: 4173, reuseExistingServer: true },
});
