import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { chromium } from "playwright";

// @AC-SAVE-001
const baseUrl = "http://127.0.0.1:4175/";
const seedUrl = baseUrl + "selenium/career-save-seed.html";
const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4175", "--strictPort"], { stdio: "ignore" });
const options = new chrome.Options().setChromeBinaryPath(chromium.executablePath())
  .addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage");
let driver;
try {
  driver = await new Builder().forBrowser("chrome").setChromeOptions(options).build();
  await driver.manage().setTimeouts({ pageLoad: 20_000, implicit: 0 });
  let loaded = false, lastError;
  for (let attempt = 0; attempt < 20 && !loaded; attempt += 1) {
    try { await driver.get(seedUrl); loaded = true; }
    catch (error) { lastError = error; await new Promise(resolve => setTimeout(resolve, 500)); }
  }
  if (!loaded) throw lastError ?? new Error("Vite server did not become available");
  try {
    await driver.wait(until.urlIs(baseUrl), 15_000);
  } catch {
    throw new Error("Seed fixture did not redirect to the app. Current URL: " + await driver.getCurrentUrl() +
      " Page text: " + (await driver.findElement(By.css("body")).getText()));
  }
  const adapterState = await driver.executeAsyncScript(async (done) => {
    try {
      const [{ IndexedDbCareerStore }, { classifyCareerSave }] = await Promise.all([
        import("/src/career-store.ts"), import("/src/career-migrations.ts"),
      ]);
      const store = new IndexedDbCareerStore();
      const records = await store.list();
      const loaded = await store.load("future-schema-career");
      done({ records, loaded, classification: loaded ? classifyCareerSave(loaded).kind : null });
    } catch (error) {
      done({ error: error instanceof Error ? error.message : String(error) });
    }
  });
  assert.ok(adapterState.records.some(item => item.id === "future-schema-career"), "Career store should list seeded future record: " + JSON.stringify(adapterState));
  assert.equal(adapterState.classification, "UNSUPPORTED");
  const body = await driver.wait(until.elementLocated(By.css("body")), 15_000);
  try {
    await driver.wait(async () => (await body.getText()).includes("newer or unsupported version"), 15_000);
  } catch {
    throw new Error("Career adapter sees unsupported save but app startup did not display recovery notice. Page text: " + (await body.getText()));
  }
  const persisted = await driver.executeAsyncScript((done) => {
    const request = indexedDB.open("ipl-franchise-manager");
    request.onerror = () => done({ error: request.error?.message });
    request.onsuccess = () => {
      const db = request.result;
      const get = db.transaction("careers", "readonly").objectStore("careers").get("future-schema-career");
      get.onsuccess = () => { const value = get.result; db.close(); done(value); };
      get.onerror = () => { const error = get.error?.message; db.close(); done({ error }); };
    };
  });
  assert.equal(persisted.schemaVersion, 99);
  assert.equal(persisted.state.futurePayload.marker, "must-remain-untouched");
  assert.ok(Number.isFinite(Date.parse(persisted.updatedAt)));
  await driver.findElement(By.xpath("//button[contains(., 'Create career')]")).click();
  await driver.wait(until.elementLocated(By.css('[data-testid="franchise-culture"]')), 15_000);
  const afterNewCareer = await driver.executeAsyncScript((done) => {
    const request = indexedDB.open("ipl-franchise-manager");
    request.onerror = () => done({ error: request.error?.message });
    request.onsuccess = () => {
      const db = request.result;
      const get = db.transaction("careers", "readonly").objectStore("careers").get("future-schema-career");
      get.onsuccess = () => { const value = get.result; db.close(); done(value); };
      get.onerror = () => { const error = get.error?.message; db.close(); done({ error }); };
    };
  });
  assert.deepEqual(afterNewCareer, persisted, "Creating a new career must not overwrite the unsupported save");
  console.log("Selenium passed: unsupported save preserved on startup and after creating a new career.");
} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
