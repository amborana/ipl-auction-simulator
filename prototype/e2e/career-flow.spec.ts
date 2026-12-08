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
  await page.goto("/");
  const futureSave = {
    id: "future-schema-career",
    schemaVersion: 99,
    engineVersion: "9.9.0",
    updatedAt: "2026-12-08T12:00:00.000Z",
    state: { futurePayload: { marker: "must-remain-untouched" } },
  };
  await page.evaluate(async (record) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager", 2);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains("careers")) request.result.createObjectStore("careers", { keyPath: "id" });
        if (!request.result.objectStoreNames.contains("auctions")) request.result.createObjectStore("auctions", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("careers", "readwrite");
      transaction.objectStore("careers").put(record);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  }, futureSave);

  const beforeReload = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const records = await new Promise<unknown[]>((resolve, reject) => {
      const request = db.transaction("careers", "readonly").objectStore("careers").getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return records;
  });
  expect(beforeReload).toContainEqual(futureSave);
  const adapterList = await page.evaluate(async () => {
    const { IndexedDbCareerStore } = await import("/src/career-store.ts");
    return new IndexedDbCareerStore().list();
  });
  expect(adapterList).toContainEqual({ id: futureSave.id, updatedAt: futureSave.updatedAt });

  await page.reload();
  await expect(page.getByText(/newer or unsupported version/i)).toBeVisible({ timeout: 15000 });
  const persisted = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const record = await new Promise<unknown>((resolve, reject) => {
      const request = db.transaction("careers", "readonly").objectStore("careers").get("future-schema-career");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return record;
  });
  expect(persisted).toEqual(futureSave);
});
