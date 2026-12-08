import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("creates a career, customises a player, negotiates and restores after reload", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Maximum pre-auction signings").fill("2");
  await page.getByLabel("Franchise to take over / replace").selectOption("chennai-super-kings");
  await page.getByRole("button", { name: /Create career/ }).click();
  await expect(page.getByRole("heading", { name: "Chennai Super Kings" })).toBeVisible();

  await page.getByLabel("Player name").fill("Test Custom Prospect");
  await page.getByRole("button", { name: /Add custom player to market/ }).click();
  await expect(page.getByText(/custom player has entered this career's market/i)).toBeVisible();

  await page.getByRole("button", { name: "Submit offer" }).click();
  await expect(page.getByText("PENDING")).toBeVisible();
  await expect(page.getByText("● Saved locally")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Chennai Super Kings" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Test Custom Prospect/ })).toBeVisible();
  await expect(page.getByText("PENDING")).toBeVisible();

  await page.getByRole("button", { name: "Advance negotiation round" }).click();
  await page.getByRole("button", { name: "Advance negotiation round" }).click();
  await expect(page.getByRole("button", { name: /Close signing window/ })).toBeEnabled();
  await page.getByRole("button", { name: /Close signing window/ }).click();
  await expect(page.getByText("SIGNING WINDOW COMPLETE")).toBeVisible();
  await expect(page.getByText("0 / 2")).toBeVisible();
});

test("has no serious automated accessibility violations on the career setup screen", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious")).toEqual([]);
});

test("keeps the career setup usable on a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Build a legacy/ })).toBeVisible();
  const documentWidth = await page.locator("body").evaluate((element) => element.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(390);
});


test("preserves an unsupported future career save without rewriting it", async ({ page }) => {
  await page.goto("/selenium/career-save-seed.html");
  await page.waitForURL("http://127.0.0.1:4173/");
  const adapterState = await page.evaluate(async () => {
    const [{ IndexedDbCareerStore }, { classifyCareerSave }] = await Promise.all([
      import("/src/career-store.ts"), import("/src/career-migrations.ts"),
    ]);
    const store = new IndexedDbCareerStore();
    const records = await store.list();
    const loaded = await store.load("future-schema-career");
    return { records, loaded, classification: loaded ? classifyCareerSave(loaded).kind : null };
  });
  expect(adapterState.records.some(item => item.id === "future-schema-career")).toBe(true);
  expect(adapterState.classification).toBe("UNSUPPORTED");
  await expect(page.getByText(/newer or unsupported version/i)).toBeVisible({ timeout: 15000 });
  const persisted = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const record = await new Promise<any>((resolve, reject) => {
      const request = db.transaction("careers", "readonly").objectStore("careers").get("future-schema-career");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return record;
  });
  expect(persisted.schemaVersion).toBe(99);
  expect(persisted.state.futurePayload.marker).toBe("must-remain-untouched");
  expect(Number.isFinite(Date.parse(persisted.updatedAt))).toBe(true);

  await page.getByRole("button", { name: /Create career/ }).click();
  await expect(page.getByTestId("franchise-culture")).toBeVisible();
  const afterNewCareer = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const record = await new Promise<any>((resolve, reject) => {
      const request = db.transaction("careers", "readonly").objectStore("careers").get("future-schema-career");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return record;
  });
  expect(afterNewCareer).toEqual(persisted);
});
