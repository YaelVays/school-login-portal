import { defineConfig, devices } from "@playwright/test";

// בדיקה מקצה לקצה: דפדפן אמיתי -> הלקוח (Vite) -> proxy -> שרת ה-.NET -> SQL Server.
// השרת והמסד מופעלים בנפרד (ראו .github/workflows/e2e.yml). כאן מופעל רק הלקוח.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:8080",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "he-IL",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:8080",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
