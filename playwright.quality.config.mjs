// Playwright + axe (acessibilidade). Usa Chrome do sistema se CHROME_PATH existir.
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./quality-tests",
  timeout: 30000,
  use: {
    baseURL: process.env.QUALITY_BASE_URL || "http://127.0.0.1:8765",
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  }
});
