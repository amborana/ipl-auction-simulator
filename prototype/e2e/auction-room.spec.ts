import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("auction room is keyboard-operable, responsive and free of serious WCAG violations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Maximum pre-auction signings").fill("0");
  await page.getByRole("button", { name: /Create career/ }).click();
  await page.getByRole("button", { name: /Close signing window/ }).click();
  await page.getByRole("button", { name: /Launch auction sandbox/ }).click();
  await expect(page.getByTestId("auction-room")).toBeVisible();

  const retentionToggle = page.getByLabel("Retain fictional player");
  await retentionToggle.focus();
  await page.keyboard.press("Space");
  await expect(retentionToggle).toBeChecked();
  await page.keyboard.press("Space");
  await expect(retentionToggle).not.toBeChecked();

  const preAuctionWidth = await page.locator("body").evaluate((element) => element.scrollWidth);
  expect(preAuctionWidth).toBeLessThanOrEqual(390);

  const violations = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.violations.filter((item) => item.impact === "critical" || item.impact === "serious")).toEqual([]);

  await page.getByRole("button", { name: "Start auction" }).click();
  await page.getByLabel("Available player").selectOption("sandbox-batter-01");
  await page.getByRole("button", { name: "Nominate selected player" }).click();
  const liveA11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(liveA11y.violations.filter((item) => item.impact === "critical" || item.impact === "serious")).toEqual([]);
  const liveWidth = await page.locator("body").evaluate((element) => element.scrollWidth);
  expect(liveWidth).toBeLessThanOrEqual(390);
  const pass = page.getByRole("button", { name: "Pass and let rivals bid" });
  await pass.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("You passed this round.", { exact: true })).toBeVisible();
});
