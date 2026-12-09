import { defineConfig, devices } from "@playwright/test";
import { ORIGINE_HOTE, PORT_HOTE } from "./navigateur/page-hote.ts";
import {
  ORIGINE_SIMULATEUR,
  PORT_SIMULATEUR,
} from "./navigateur/simulateur.ts";

export default defineConfig({
  testDir: "navigateur",
  testMatch: "**/*.e2e.ts",
  outputDir: "navigateur/resultats",
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: ORIGINE_HOTE, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: [
    {
      command: "node server/server.ts",
      env: { PORT: String(PORT_SIMULATEUR) },
      url: `${ORIGINE_SIMULATEUR}/robots.txt`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "node navigateur/page-hote.ts",
      url: ORIGINE_HOTE,
      env: { PORT: String(PORT_HOTE) },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
