import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("pagina inicial carrega e acessibilidade sem violacao critica", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  const criticas = results.violations.filter((v) => v.impact === "critical");
  expect(criticas, JSON.stringify(criticas.map((v) => v.id))).toEqual([]);
});
